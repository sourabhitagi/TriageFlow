# TriageFlow Frontend

Owner: **Shrihari (Shadow)** — `backend/` + `frontend/`, branch `shrihari-app`.
ML engine + data: Sourabh (`ml/` + `data/`, branch `sourabh-ml`).

React + Vite single-page scrolling experience: animated hero with live stat
counters, sticky nav with smooth scroll, scroll-reveal sections — Dashboard,
Report a Bug (samples + Preview + Triage & Assign), Triage Result, Bug Queue
(search/filter/status dropdown), How It Works, and Model info. Every control
calls the real backend API (`/api` proxied to `http://localhost:8000`); if the
backend is down the UI shows a clear error with Retry instead of fake data.
Respects `prefers-reduced-motion`.

## Run

Start the backend first (see `../backend/README.md` or `run-backend.bat`),
then:

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

## Build

```bash
npm run build
```
