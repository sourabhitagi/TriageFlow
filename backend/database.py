"""SQLite storage for TriageFlow backend (Shadow / Shrihari).

Tables: developers, bugs. DB path configurable via TRIAGEFLOW_DB env var
(used by tests to run against a throwaway database).
"""
from __future__ import annotations

import json
import os
import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent

# Seeded to match ml/src/assignment.py DEVELOPERS (names + teams).
# Expertise lists cover every module with at least two developers.
DEVELOPERS = [
    {"name": "Ananya Rao", "team": "Identity Team", "expertise": ["Authentication", "API / Backend"]},
    {"name": "Rohit Shetty", "team": "Payments Team", "expertise": ["Payment", "Database"]},
    {"name": "Priya Nair", "team": "Platform Team", "expertise": ["Database", "API / Backend"]},
    {"name": "Karan Mehta", "team": "Web Team", "expertise": ["User Interface", "Notifications"]},
    {"name": "Sneha Kulkarni", "team": "Backend Team", "expertise": ["API / Backend", "Authentication"]},
    {"name": "Arjun Patil", "team": "Engagement Team", "expertise": ["Notifications", "User Interface"]},
    {"name": "Divya Iyer", "team": "Payments Team", "expertise": ["Payment", "Authentication"]},
    {"name": "Vikram Joshi", "team": "Web Team", "expertise": ["User Interface", "API / Backend"]},
]

# Sample bugs seeded on first run so the dashboard is not empty.
# (title, description, reporter, module, confidence, severity, sla, assigned_to, team, status, days_ago)
SAMPLE_BUGS = [
    ("Login fails with correct password",
     "Users enter the correct password but login is rejected with invalid credentials error on the sign in page.",
     "qa.priya", "Authentication", 0.91, "Critical", 4, "Ananya Rao", "Identity Team", "Open", 0),
    ("Payment charged twice for one order",
     "Checkout charged the customer card twice for a single order and both transactions show in billing history.",
     "support.rahul", "Payment", 0.94, "Critical", 4, "Rohit Shetty", "Payments Team", "In Progress", 1),
    ("Dashboard charts overlap on mobile",
     "On small screens the dashboard charts overlap the sidebar and buttons are not clickable in the user interface.",
     "tester.meera", "User Interface", 0.88, "Medium", 72, "Karan Mehta", "Web Team", "Open", 1),
    ("API returns 500 on profile update",
     "PUT profile endpoint returns a 500 server error whenever the user changes their display name via the API.",
     "dev.kiran", "API / Backend", 0.9, "High", 24, "Sneha Kulkarni", "Backend Team", "Open", 2),
    ("Email notifications delayed by hours",
     "Password reset email notifications arrive several hours late, users cannot reset their account in time.",
     "qa.priya", "Notifications", 0.86, "High", 24, "Arjun Patil", "Engagement Team", "Open", 2),
    ("Database query timeout on reports page",
     "Reports page fails with a database query timeout when filtering more than thirty days of records.",
     "ops.vikas", "Database", 0.89, "High", 24, "Priya Nair", "Platform Team", "In Progress", 3),
    ("OTP code not received on login",
     "OTP sms code is not delivered during login, users are stuck on the verification screen.",
     "support.rahul", "Authentication", 0.82, "High", 24, "Divya Iyer", "Payments Team", "Open", 3),
    ("Refund status not updating in UI",
     "Refund completed in payment gateway but the orders page still shows refund pending in the interface.",
     "tester.meera", "Payment", 0.8, "Medium", 72, "Divya Iyer", "Payments Team", "Resolved", 5),
]


def db_path() -> Path:
    raw = os.environ.get("TRIAGEFLOW_DB", "").strip()
    if raw:
        return Path(raw)
    return BACKEND_DIR / "triageflow.db"


def connect() -> sqlite3.Connection:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn


def _now() -> datetime:
    return datetime.now(timezone.utc)


def init_db() -> None:
    conn = connect()
    try:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS developers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL UNIQUE,
                team TEXT NOT NULL,
                expertise TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS bugs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                reporter TEXT NOT NULL,
                module TEXT NOT NULL,
                module_confidence REAL NOT NULL DEFAULT 0,
                severity TEXT NOT NULL,
                severity_reasons TEXT NOT NULL DEFAULT '[]',
                sla_hours INTEGER NOT NULL DEFAULT 72,
                duplicate INTEGER NOT NULL DEFAULT 0,
                duplicate_of INTEGER,
                similar_bugs TEXT NOT NULL DEFAULT '[]',
                assigned_to TEXT,
                team TEXT,
                assignment_reason TEXT,
                priority_score REAL,
                engine TEXT NOT NULL DEFAULT 'mock',
                status TEXT NOT NULL DEFAULT 'Open',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        if conn.execute("SELECT COUNT(*) FROM developers").fetchone()[0] == 0:
            conn.executemany(
                "INSERT INTO developers (name, team, expertise) VALUES (?, ?, ?)",
                [(d["name"], d["team"], json.dumps(d["expertise"])) for d in DEVELOPERS],
            )
        if conn.execute("SELECT COUNT(*) FROM bugs").fetchone()[0] == 0:
            for (title, desc, reporter, module, conf, sev, sla, who, team, status, days) in SAMPLE_BUGS:
                ts = (_now() - timedelta(days=days)).isoformat()
                conn.execute(
                    """INSERT INTO bugs (title, description, reporter, module, module_confidence,
                       severity, severity_reasons, sla_hours, duplicate, duplicate_of, similar_bugs,
                       assigned_to, team, assignment_reason, priority_score, engine, status,
                       created_at, updated_at)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, NULL, '[]', ?, ?, ?, ?, 'seed', ?, ?, ?)""",
                    (title, desc, reporter, module, conf, sev,
                     json.dumps([f"Seeded sample bug classified as {sev} severity."]),
                     sla, who, team,
                     f"{who} ({team}) covers {module} and had the lightest open queue at seed time.",
                     {"Critical": 95, "High": 75, "Medium": 50, "Low": 25}[sev],
                     status, ts, ts),
                )
        conn.commit()
    finally:
        conn.close()


def list_developers(conn: sqlite3.Connection) -> list[dict]:
    """Developers in the exact shape ml.src.engine.triage expects."""
    rows = conn.execute("SELECT * FROM developers ORDER BY id").fetchall()
    devs = []
    for r in rows:
        open_bugs = conn.execute(
            "SELECT COUNT(*) FROM bugs WHERE assigned_to = ? AND status IN ('Open', 'In Progress')",
            (r["name"],),
        ).fetchone()[0]
        devs.append({
            "name": r["name"],
            "team": r["team"],
            "expertise": json.loads(r["expertise"]),
            "open_bugs": open_bugs,
        })
    return devs


def list_past_bugs(conn: sqlite3.Connection) -> list[dict]:
    """Past bugs in the exact shape ml.src.engine.triage expects."""
    rows = conn.execute(
        "SELECT id, title, description, module, severity, status FROM bugs ORDER BY id"
    ).fetchall()
    return [dict(r) for r in rows]


def bug_to_dict(row: sqlite3.Row) -> dict:
    d = dict(row)
    d["severity_reasons"] = json.loads(d.get("severity_reasons") or "[]")
    d["similar_bugs"] = json.loads(d.get("similar_bugs") or "[]")
    d["duplicate"] = bool(d.get("duplicate"))
    return d


def get_bug(conn: sqlite3.Connection, bug_id: int) -> dict | None:
    row = conn.execute("SELECT * FROM bugs WHERE id = ?", (bug_id,)).fetchone()
    return bug_to_dict(row) if row else None


def insert_bug(conn: sqlite3.Connection, payload: dict, decision: dict) -> dict:
    ts = _now().isoformat()
    similar = decision.get("similar_bugs") or []
    duplicate_of = None
    if decision.get("duplicate") and similar:
        duplicate_of = similar[0].get("id")
    cur = conn.execute(
        """INSERT INTO bugs (title, description, reporter, module, module_confidence, severity,
           severity_reasons, sla_hours, duplicate, duplicate_of, similar_bugs, assigned_to, team,
           assignment_reason, priority_score, engine, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            payload["title"], payload["description"], payload["reporter"],
            decision["module"], decision.get("module_confidence", 0),
            decision["severity"], json.dumps(decision.get("severity_reasons") or []),
            decision.get("sla_hours", 72), 1 if decision.get("duplicate") else 0,
            duplicate_of, json.dumps(similar),
            decision.get("assigned_to"), decision.get("team"),
            decision.get("assignment_reason"), decision.get("priority_score"),
            decision.get("engine", "mock"), decision.get("status", "Open"), ts, ts,
        ),
    )
    conn.commit()
    return get_bug(conn, cur.lastrowid)
