"""ML adapter for TriageFlow backend (Shadow / Shrihari).

Contract
--------
Input : title (str), description (str), reporter (str)  [reporter is stored,
        not used by the engine], plus DB context: past_bugs and developers.
Output: dict with module, module_confidence, severity, severity_score,
        severity_reasons, sla_hours, duplicate, similar_bugs, assigned_to,
        team, assignment_reason, priority_score, status, engine, ml.

Real engine (Sourabh, ml/):  from ml.src.engine import triage
    triage(title, description, past_bugs, developers)
    past_bugs  = [{id, title, description, module, severity, status}]
    developers = [{name, team, expertise: [modules], open_bugs}]

If the real engine cannot be imported (ml/ not present next to backend/,
models missing, scikit-learn not installed) or TRIAGEFLOW_FORCE_MOCK=1,
a deterministic keyword/similarity MOCK engine is used instead and every
response is labelled engine="mock". Mock numbers are never presented as
real ML accuracy.
"""
from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
REPO_ROOT = BACKEND_DIR.parent

MODULES = [
    "Authentication",
    "Payment",
    "Database",
    "User Interface",
    "API / Backend",
    "Notifications",
]
SEVERITIES = ["Critical", "High", "Medium", "Low"]
SLA_HOURS = {"Critical": 4, "High": 24, "Medium": 72, "Low": 168}

_real_triage = None
_real_error: str | None = None
_import_attempted = False


def _load_real_engine():
    global _real_triage, _real_error, _import_attempted
    if _import_attempted:
        return _real_triage
    _import_attempted = True
    if os.environ.get("TRIAGEFLOW_FORCE_MOCK") == "1":
        _real_error = "TRIAGEFLOW_FORCE_MOCK=1"
        return None
    for p in (str(REPO_ROOT), str(BACKEND_DIR)):
        if p not in sys.path:
            sys.path.insert(0, p)
    try:
        from ml.src.engine import triage as _triage  # type: ignore

        _real_triage = _triage
    except Exception as exc:  # ImportError, missing model files, sklearn, ...
        _real_error = f"{type(exc).__name__}: {exc}"
        _real_triage = None
    return _real_triage


def engine_name() -> str:
    return "ml" if _load_real_engine() is not None else "mock"


# ---------------------------------------------------------------- mock engine
_MODULE_KEYWORDS = {
    "Authentication": ["login", "log in", "sign in", "password", "otp", "auth",
                       "session", "token", "register", "signup", "sign up", "credentials"],
    "Payment": ["payment", "pay", "checkout", "card", "billing", "refund",
                "transaction", "invoice", "charge", "upi", "gateway"],
    "Database": ["database", "query", "sql", "table", "record", "migration",
                 "data loss", "timeout on reports"],
    "User Interface": ["ui", "interface", "button", "screen", "page layout", "css",
                       "overlap", "mobile", "dashboard chart", "click", "display"],
    "API / Backend": ["api", "endpoint", "server", "500", "backend", "request",
                      "response", "status code"],
    "Notifications": ["notification", "email", "sms", "alert", "push", "reminder", "otp sms"],
}
_CRITICAL = ["crash", "data loss", "charged twice", "double charge", "cannot login",
             "login fails", "security", "breach", "down", "all users", "payment failed for all"]
_HIGH = ["fails", "error", "500", "timeout", "not received", "delayed", "broken", "stuck"]
_LOW = ["typo", "color", "spacing", "minor", "cosmetic", "alignment"]
_STOP = set("the a an and or to of in on for is are was were with when user users page".split())


def _tokens(text: str) -> set[str]:
    return {t for t in re.findall(r"[a-z0-9]+", text.lower()) if t not in _STOP and len(t) > 2}


def _mock_triage(title: str, description: str, past_bugs: list[dict], developers: list[dict]) -> dict:
    text = f"{title} {description}".lower()
    scores = {}
    for module, words in _MODULE_KEYWORDS.items():
        scores[module] = sum(2 if w in title.lower() else 1 for w in words if w in text)
    module = max(scores, key=lambda m: scores[m])
    top = scores[module]
    confidence = round(min(0.95, 0.45 + 0.12 * top), 2) if top else 0.4
    if top == 0:
        module = "API / Backend"

    reasons: list[str] = []
    if any(w in text for w in _CRITICAL):
        severity = "Critical"
        reasons.append("Report describes a critical failure (crash, data/payment or login blocking impact).")
    elif any(w in text for w in _HIGH):
        severity = "High"
        reasons.append("Report describes a broken flow or server error affecting users.")
    elif any(w in text for w in _LOW):
        severity = "Low"
        reasons.append("Report looks cosmetic / minor with no functional blockage.")
    else:
        severity = "Medium"
        reasons.append("No critical or cosmetic signals found; defaulting to Medium impact.")
    reasons.append(f"Keyword signals point to the {module} module (mock engine).")

    mine = _tokens(f"{title} {description}")
    similar = []
    for b in past_bugs:
        other = _tokens(f"{b.get('title','')} {b.get('description','')}")
        if not mine or not other:
            continue
        sim = len(mine & other) / len(mine | other)
        if sim >= 0.2:
            similar.append({
                "id": b.get("id"), "title": b.get("title"),
                "similarity": round(sim, 3), "module": b.get("module"),
                "severity": b.get("severity"), "status": b.get("status"),
            })
    similar.sort(key=lambda s: s["similarity"], reverse=True)
    similar = similar[:3]
    duplicate = bool(similar and similar[0]["similarity"] >= 0.55)

    candidates = [d for d in developers if module in (d.get("expertise") or [])] or developers
    chosen = min(candidates, key=lambda d: d.get("open_bugs", 0)) if candidates else None
    if chosen:
        assigned_to, team = chosen["name"], chosen["team"]
        n_open = chosen.get("open_bugs", 0)
        assignment_reason = (
            f"{assigned_to} ({team}) covers {module} and has the lightest open queue "
            f"({n_open} open bug{'s' if n_open != 1 else ''}) among matching developers."
        )
    else:
        assigned_to = team = None
        assignment_reason = "No developer available for assignment."

    sev_weight = {"Critical": 95, "High": 75, "Medium": 50, "Low": 25}[severity]
    return {
        "module": module,
        "module_confidence": confidence,
        "severity": severity,
        "severity_score": round(sev_weight / 100, 2),
        "severity_reasons": reasons,
        "sla_hours": SLA_HOURS[severity],
        "duplicate": duplicate,
        "similar_bugs": similar,
        "assigned_to": assigned_to,
        "team": team,
        "assignment_reason": assignment_reason,
        "priority_score": round(sev_weight * (0.7 + 0.3 * confidence), 1),
        "status": "Duplicate" if duplicate else "Open",
        "engine": "mock",
        "ml": {
            "module_model": "mock-keyword",
            "severity_model": "mock-keyword",
            "note": "Mock fallback engine — real ml/ engine not imported. "
                    "These are not trained-model predictions or accuracy figures.",
        },
    }


# ------------------------------------------------------------------- public API
def triage_bug(title: str, description: str, past_bugs: list[dict], developers: list[dict]) -> dict:
    """Run triage via the real ML engine when available, else the mock."""
    real = _load_real_engine()
    if real is not None:
        try:
            result = dict(real(title, description, past_bugs, developers))
            # Real engine returns duplicate as a verdict dict
            # {is_duplicate, level, of, similarity}; normalize to the API
            # contract (bool + detail) so DB/frontend never see a truthy dict.
            verdict = result.get("duplicate")
            if isinstance(verdict, dict):
                result["duplicate_detail"] = verdict
                result["duplicate"] = bool(verdict.get("is_duplicate"))
            else:
                result["duplicate"] = bool(verdict)
                result.setdefault("duplicate_detail", None)
            result["status"] = "Duplicate" if result["duplicate"] else "Open"
            result["engine"] = "ml"
            return result
        except Exception as exc:  # engine present but failed at runtime
            global _real_error
            _real_error = f"real engine failed: {type(exc).__name__}: {exc}"
    return _mock_triage(title, description, past_bugs, developers)


def _read_metrics() -> dict | None:
    """Read ml/metrics.json when present; never hardcode Sourabh's metrics."""
    candidates = [
        REPO_ROOT / "ml" / "metrics.json",
        Path(os.environ.get("TRIAGEFLOW_METRICS", "")) if os.environ.get("TRIAGEFLOW_METRICS") else None,
    ]
    for path in candidates:
        if path and path.is_file():
            try:
                return json.loads(path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError):
                return None
    return None


def model_info() -> dict:
    engine = engine_name()
    metrics = _read_metrics() or {}
    # Tolerate a few plausible key spellings / nesting in metrics.json.
    def _search(obj, keys):
        if isinstance(obj, dict):
            for k in keys:
                if obj.get(k) is not None and not isinstance(obj[k], (dict, list)):
                    return obj[k]
            for v in obj.values():
                found = _search(v, keys)
                if found is not None:
                    return found
        return None

    def pick(*keys):
        return _search(metrics, keys)

    info = {
        "engine": engine,
        "modules": MODULES,
        "severities": SEVERITIES,
        "sla_hours": SLA_HOURS,
        "module_model": (metrics.get("module") or {}).get("chosen") or pick("module_model", "moduleModel") or ("Logistic Regression" if engine == "ml" else "mock-keyword"),
        "severity_model": (metrics.get("severity") or {}).get("chosen") or pick("severity_model", "severityModel") or ("Naive Bayes" if engine == "ml" else "mock-keyword"),
        "dataset_size": pick("dataset_size", "datasetSize", "train_size", "n_samples"),
        "test_size": pick("test_size", "testSize"),
        "module_accuracy": (metrics.get("module") or {}).get("test_accuracy", pick("module_accuracy", "moduleAccuracy")),
        "severity_accuracy": (metrics.get("severity") or {}).get("test_accuracy", pick("severity_accuracy", "severityAccuracy")),
        "metrics_source": "ml/metrics.json" if metrics else None,
    }
    if engine == "mock":
        info["note"] = (
            "Mock fallback engine is active (real ml/ engine not imported"
            + (f": {_real_error}" if _real_error else "")
            + "). Accuracy/dataset fields are null unless ml/metrics.json is present; "
              "mock output is not trained-model accuracy."
        )
    else:
        info["note"] = "Real ML engine (ml/src/engine.py) is active. Metrics read from ml/metrics.json."
    return info
