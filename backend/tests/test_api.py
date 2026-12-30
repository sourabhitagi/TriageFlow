"""API tests for TriageFlow backend.

Runs against a throwaway SQLite DB with the mock engine forced, so the
mock fallback path is covered even when Sourabh's ml/ is present.
Run from backend/:  python -m pytest tests -q
"""
import os
import sys
import tempfile
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND))
os.environ["TRIAGEFLOW_DB"] = str(Path(tempfile.mkdtemp()) / "test_triageflow.db")
os.environ["TRIAGEFLOW_FORCE_MOCK"] = "1"

from fastapi.testclient import TestClient  # noqa: E402

import main  # noqa: E402

client = TestClient(main.app)

PAYMENT_BUG = {
    "title": "Checkout payment fails with card error",
    "description": "Customers cannot complete checkout, payment gateway returns a card error for every transaction.",
    "reporter": "qa.tester",
}
LOGIN_BUG = {
    "title": "Login fails with correct password",
    "description": "Users enter the correct password but login is rejected with invalid credentials error on the sign in page.",
    "reporter": "qa.tester",
}


def test_health():
    r = client.get("/")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"
    assert r.json()["engine"] == "mock"


def test_model_info_mock_labelled():
    r = client.get("/api/model")
    assert r.status_code == 200
    body = r.json()
    assert body["engine"] == "mock"
    assert body["modules"] == [
        "Authentication", "Payment", "Database",
        "User Interface", "API / Backend", "Notifications",
    ]
    assert body["sla_hours"] == {"Critical": 4, "High": 24, "Medium": 72, "Low": 168}
    # No ml/metrics.json next to staging backend -> no invented accuracy.
    if body["metrics_source"] is None:
        assert body["module_accuracy"] is None
        assert body["dataset_size"] is None


def test_list_bugs_seeded_with_stats():
    r = client.get("/api/bugs")
    assert r.status_code == 200
    body = r.json()
    assert body["stats"]["total"] >= 8  # seeded sample bugs
    assert len(body["bugs"]) == body["stats"]["total"]
    for key in ("open", "critical_high", "duplicates", "by_module", "by_severity", "by_status"):
        assert key in body["stats"]


def test_preview_does_not_save():
    before = client.get("/api/bugs").json()["stats"]["total"]
    r = client.post("/api/triage", json=PAYMENT_BUG)
    assert r.status_code == 200
    body = r.json()
    assert body["saved"] is False
    assert body["id"] is None
    assert body["module"] == "Payment"
    assert body["engine"] == "mock"
    assert body["assigned_to"]
    assert body["sla_hours"] in (4, 24, 72, 168)
    after = client.get("/api/bugs").json()["stats"]["total"]
    assert after == before


def test_create_bug_saves_and_returns_decision():
    before = client.get("/api/bugs").json()["stats"]["total"]
    r = client.post("/api/bugs", json={
        "title": "Email notification for invoice not sent",
        "description": "Invoice email notification is never sent after a successful payment, customers get no receipt alert.",
        "reporter": "support.agent",
    })
    assert r.status_code == 201
    body = r.json()
    assert body["saved"] is True
    assert isinstance(body["id"], int)
    assert body["module"] in ("Notifications", "Payment")
    assert body["status"] in ("Open", "Duplicate")
    assert body["assigned_to"] and body["team"] and body["assignment_reason"]
    assert client.get("/api/bugs").json()["stats"]["total"] == before + 1


def test_duplicate_detection():
    # Near-identical to a seeded bug -> duplicate verdict + similar bugs.
    r = client.post("/api/triage", json=LOGIN_BUG)
    assert r.status_code == 200
    body = r.json()
    assert body["module"] == "Authentication"
    assert body["duplicate"] is True
    assert body["similar_bugs"]
    assert body["similar_bugs"][0]["similarity"] >= 0.55
    assert body["status"] == "Duplicate"


def test_status_change_flow():
    created = client.post("/api/bugs", json={
        "title": "Profile API endpoint returns 500 error",
        "description": "The profile API endpoint returns a 500 server error whenever a user updates their display name.",
        "reporter": "dev.tester",
    }).json()
    bug_id = created["id"]
    if created["status"] == "Duplicate":  # reopen first if flagged duplicate
        r = client.post(f"/api/bugs/{bug_id}/status", json={"status": "Open"})
        assert r.status_code == 200
    r = client.post(f"/api/bugs/{bug_id}/status", json={"status": "In Progress"})
    assert r.status_code == 200
    assert r.json()["status"] == "In Progress"
    r = client.post(f"/api/bugs/{bug_id}/status", json={"status": "Resolved"})
    assert r.status_code == 200
    assert r.json()["status"] == "Resolved"
    # Resolved -> In Progress is not an allowed transition.
    r = client.post(f"/api/bugs/{bug_id}/status", json={"status": "In Progress"})
    assert r.status_code == 422


def test_status_invalid_value_and_missing_bug():
    r = client.post("/api/bugs/1/status", json={"status": "Banana"})
    assert r.status_code == 422
    r = client.post("/api/bugs/999999/status", json={"status": "Open"})
    assert r.status_code == 404


def test_validation_rejects_short_input():
    r = client.post("/api/bugs", json={"title": "x", "description": "short", "reporter": ""})
    assert r.status_code == 422
    r = client.post("/api/triage", json={"title": "Valid title here", "description": "tiny", "reporter": "qa"})
    assert r.status_code == 422


def test_assignment_picks_developer_covering_module():
    r = client.post("/api/triage", json={
        "title": "Database migration breaks records table",
        "description": "Running the database migration corrupts records in the users table and queries start failing.",
        "reporter": "ops.tester",
    })
    body = r.json()
    assert body["module"] == "Database"
    assert body["assigned_to"] in ("Rohit Shetty", "Priya Nair", "Sneha Kulkarni")
