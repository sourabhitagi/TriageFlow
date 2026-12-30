# TriageFlow Backend

Owner: **Shrihari (Shadow)** — `backend/` + `frontend/`, branch `shrihari-app`.
ML engine + data: Sourabh (`ml/` + `data/`, branch `sourabh-ml`).

Python + FastAPI + SQLite (stdlib `sqlite3`). No auth/login (out of scope).

## Files

- `main.py` — FastAPI app and the 5 API endpoints (+ `GET /` health)
- `database.py` — SQLite schema (`bugs`, `developers`), seed developers + sample bugs
- `triage_engine.py` — ML adapter: imports `ml.src.engine.triage` when available,
  otherwise a deterministic, clearly labelled mock fallback (`engine: "mock"`)
- `tests/test_api.py` — pytest suite (mock fallback path, throwaway DB)

## Run

```bash
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

`requirements.txt` includes scikit-learn + joblib so the backend can import
Sourabh's real ML engine (also in `ml/requirements.txt`). Without them the
backend still runs on the mock fallback and says so in every response.

Database file: `backend/triageflow.db` (override with `TRIAGEFLOW_DB` env var).
Force the mock engine with `TRIAGEFLOW_FORCE_MOCK=1` (used by tests).

## Endpoints

- `POST /api/triage` — preview decision, does not save
- `POST /api/bugs` — triage + save, returns saved bug (201)
- `GET /api/bugs` — list + dashboard stats
- `POST /api/bugs/{id}/status` — validated status transitions, 404 for missing id
- `GET /api/model` — engine/model info; metrics read from `ml/metrics.json`
  when present, never hardcoded; mock mode reports null accuracy

## Tests

```bash
pip install -r requirements-dev.txt
python -m pytest tests -q
```
