"""TriageFlow backend API (Shadow / Shrihari — backend/ + frontend/).

Endpoints:
  GET  /                        health
  POST /api/triage              preview triage decision (does NOT save)
  POST /api/bugs                triage + save, returns saved bug (201)
  GET  /api/bugs                bug list + dashboard stats
  POST /api/bugs/{id}/status    status change (validated transitions)
  GET  /api/model               model/engine info

Run:  uvicorn main:app --reload --port 8000   (from backend/)
"""
from __future__ import annotations

from collections import Counter
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import database
import triage_engine

@asynccontextmanager
async def lifespan(_app: FastAPI):
    database.init_db()
    yield


app = FastAPI(title="TriageFlow API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

STATUSES = ["Open", "In Progress", "Resolved", "Duplicate"]
ALLOWED_TRANSITIONS = {
    "Open": {"Open", "In Progress", "Resolved", "Duplicate"},
    "In Progress": {"In Progress", "Open", "Resolved", "Duplicate"},
    "Resolved": {"Resolved", "Open"},
    "Duplicate": {"Duplicate", "Open"},
}


class BugIn(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=5000)
    reporter: str = Field(..., min_length=1, max_length=100)


class StatusIn(BaseModel):
    status: str = Field(..., min_length=1, max_length=30)


@app.get("/")
def health() -> dict:
    database.init_db()
    return {"status": "ok", "service": "TriageFlow API", "engine": triage_engine.engine_name()}


def _decision(payload: BugIn) -> dict:
    database.init_db()
    conn = database.connect()
    try:
        past = database.list_past_bugs(conn)
        devs = database.list_developers(conn)
    finally:
        conn.close()
    return triage_engine.triage_bug(payload.title.strip(), payload.description.strip(), past, devs)


@app.post("/api/triage")
def preview_triage(payload: BugIn) -> dict:
    """Preview the triage decision without saving anything."""
    decision = _decision(payload)
    return {
        "id": None,
        "saved": False,
        "title": payload.title.strip(),
        "description": payload.description.strip(),
        "reporter": payload.reporter.strip(),
        **decision,
    }


@app.post("/api/bugs", status_code=201)
def create_bug(payload: BugIn) -> dict:
    """Triage and save a bug; returns the saved bug."""
    decision = _decision(payload)
    conn = database.connect()
    try:
        saved = database.insert_bug(
            conn,
            {
                "title": payload.title.strip(),
                "description": payload.description.strip(),
                "reporter": payload.reporter.strip(),
            },
            decision,
        )
    finally:
        conn.close()
    # Carry the full decision (incl. ml detail) alongside the saved row.
    return {**saved, "saved": True, "severity_score": decision.get("severity_score"),
            "ml": decision.get("ml")}


@app.get("/api/bugs")
def list_bugs() -> dict:
    database.init_db()
    conn = database.connect()
    try:
        rows = conn.execute("SELECT * FROM bugs ORDER BY id DESC").fetchall()
        bugs = [database.bug_to_dict(r) for r in rows]
    finally:
        conn.close()
    stats = {
        "total": len(bugs),
        "open": sum(1 for b in bugs if b["status"] in ("Open", "In Progress")),
        "critical_high": sum(1 for b in bugs if b["severity"] in ("Critical", "High")
                             and b["status"] in ("Open", "In Progress")),
        "duplicates": sum(1 for b in bugs if b["duplicate"] or b["status"] == "Duplicate"),
        "by_module": dict(Counter(b["module"] for b in bugs)),
        "by_severity": dict(Counter(b["severity"] for b in bugs)),
        "by_status": dict(Counter(b["status"] for b in bugs)),
    }
    return {"bugs": bugs, "stats": stats, "engine": triage_engine.engine_name()}


@app.post("/api/bugs/{bug_id}/status")
def change_status(bug_id: int, payload: StatusIn) -> dict:
    new_status = payload.status.strip()
    if new_status not in STATUSES:
        raise HTTPException(status_code=422,
                            detail=f"Invalid status '{new_status}'. Allowed: {', '.join(STATUSES)}")
    database.init_db()
    conn = database.connect()
    try:
        bug = database.get_bug(conn, bug_id)
        if bug is None:
            raise HTTPException(status_code=404, detail=f"Bug {bug_id} not found")
        if new_status not in ALLOWED_TRANSITIONS.get(bug["status"], set()):
            raise HTTPException(
                status_code=422,
                detail=f"Cannot move bug from '{bug['status']}' to '{new_status}'. "
                       f"Allowed: {', '.join(sorted(ALLOWED_TRANSITIONS[bug['status']]))}",
            )
        conn.execute(
            "UPDATE bugs SET status = ?, updated_at = ? WHERE id = ?",
            (new_status, datetime.now(timezone.utc).isoformat(), bug_id),
        )
        conn.commit()
        return database.get_bug(conn, bug_id)
    finally:
        conn.close()


@app.get("/api/model")
def model() -> dict:
    return triage_engine.model_info()
