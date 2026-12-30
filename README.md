<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:155e75,100:0891b2&height=220&section=header&text=TriageFlow&fontSize=72&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Software%20Bug%20Triage%20System%20·%20NLP%20%2B%20Machine%20Learning&descAlignY=58&descSize=18" width="100%" alt="TriageFlow banner" />

### 🐛 A bug report goes in. A decision comes out — in seconds.

TriageFlow reads an incoming bug report and decides **which module it belongs to, how severe it is, whether it is a duplicate, and which developer should fix it** — using classical **NLP + Machine Learning**, no LLM API. Every decision comes with reasons a human can verify and override.

<p>
  <img src="https://img.shields.io/badge/status-working-brightgreen?style=for-the-badge" alt="Status" />
  <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
  <img src="https://img.shields.io/badge/scikit--learn-ML-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white" alt="scikit-learn" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/React%20%2B%20Vite-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/SQLite-Database-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
</p>

<p>
  <a href="#-how-to-run"><img src="https://img.shields.io/badge/▶_Run_it_in_1_click-0891b2?style=for-the-badge" alt="Run it" /></a>
  <a href="#-system-flow"><img src="https://img.shields.io/badge/🔀_See_the_flow-155e75?style=for-the-badge" alt="Flow" /></a>
  <a href="#-model-results"><img src="https://img.shields.io/badge/📊_Model_results-0f172a?style=for-the-badge" alt="Results" /></a>
  <a href="#-api-reference"><img src="https://img.shields.io/badge/🔌_API_docs-334155?style=for-the-badge" alt="API" /></a>
</p>

| 🎯 Module accuracy | 🗂️ Training reports | 🧩 Modules | ⏱️ Critical SLA |
|:---:|:---:|:---:|:---:|
| **88.9%** on unseen scenarios | **288** labelled | **6** | **4 hours** |

</div>

---

## ✨ Highlights

<table>
<tr>
<td width="33%" align="center"><h3>🧠 NLP + ML, built by us</h3>TF-IDF + Naive Bayes vs Logistic Regression, trained and evaluated honestly on held-out scenarios. No ChatGPT API.</td>
<td width="33%" align="center"><h3>🔍 Explainable decisions</h3>Confidence, severity reasons, duplicate similarity, and assignment reason shown for every bug.</td>
<td width="33%" align="center"><h3>⚡ One-click run</h3><code>run-all.bat</code> installs and starts backend + frontend. Dashboard at <code>localhost:5173</code>.</td>
</tr>
<tr>
<td align="center"><h3>👥 Smart assignment</h3>Module experts first, then least open workload — critical bugs never wait in a queue.</td>
<td align="center"><h3>🛡️ Severity safety net</h3>Impact phrases like "money deducted" or "data loss" auto-escalate severity.</td>
<td align="center"><h3>🎬 Animated dashboard</h3>React UI with cyber video hero, queue stats, search, filters, and live status updates.</td>
</tr>
</table>

<details>
<summary><b>🤔 Wait — is this really AI if there is no ChatGPT?</b></summary>

Yes. This is **classical AI / NLP**: text understanding (tokenization, stemming, TF-IDF), machine-learning classification (Naive Bayes, Logistic Regression), and similarity matching (cosine similarity for duplicates). LLMs are only one type of AI — spam filters, search ranking, and recommendations are classical ML, and TriageFlow uses the same family of techniques, trained on our own labelled dataset.

</details>

<details>
<summary><b>🎓 What will an evaluator see in the demo?</b></summary>

1. Submit a payment bug → **Payment · Critical · Payments Team**, with reasons
2. Submit a known login crash → flagged as a **duplicate** of the original
3. Submit a small UI glitch → **User Interface · Low · Web Team**
4. Change a bug's status in the queue and watch dashboard stats update
5. Open `/api/model` to show algorithm, dataset size, and accuracy

</details>

## Table of Contents

- [Problem](#-problem)
- [What TriageFlow Does](#-what-triageflow-does)
- [System Flow](#-system-flow)
- [Architecture](#-architecture)
- [NLP + ML Pipeline](#-nlp--ml-pipeline)
- [Modules and Severity](#-modules-and-severity)
- [Duplicate Detection](#-duplicate-detection)
- [Developer Assignment](#-developer-assignment)
- [API Reference](#-api-reference)
- [Database Design](#-database-design)
- [How to Run](#-how-to-run)
- [Demo Scenarios](#-demo-scenarios)
- [Model Results](#-model-results)
- [Project Structure](#-project-structure)
- [Team and Ownership](#-team-and-ownership)
- [Testing](#-testing)
- [Limitations and Future Work](#-limitations-and-future-work)

## ❓ Problem

In a software team, every new bug report has to be read by a human who decides which module is broken, how urgent it is, whether it was already reported, and who should fix it. Manual triage is slow, inconsistent, and delays critical bugs. TriageFlow automates the first decision in seconds, with reasons a human can verify.

## 🚀 What TriageFlow Does

| Step | What happens |
|---|---|
| 1. Report | Tester/user submits a bug title + description |
| 2. Understand | NLP cleans the text (tokenize, stopwords, stemming) |
| 3. Classify | ML predicts the **module** and **severity** with confidence |
| 4. Check duplicates | TF-IDF cosine similarity against past bugs |
| 5. Assign | Best developer chosen by expertise + current workload |
| 6. Track | Bug enters the dashboard queue with SLA and status |

## 🔀 System Flow

```mermaid
flowchart TD
    A[Bug report submitted<br/>title + description] --> B[NLP preprocessing<br/>lowercase, tokenize,<br/>stopwords, stemming]
    B --> C[TF-IDF vectorization<br/>unigrams + bigrams]
    C --> D[Module classifier<br/>Logistic Regression]
    C --> E[Severity classifier<br/>Naive Bayes]
    C --> F[Duplicate detection<br/>cosine similarity vs past bugs]
    E --> G{Impact safety check<br/>money deducted, data loss,<br/>crash, all users affected?}
    G -- Yes --> H[Escalate severity]
    G -- No --> I[Keep ML severity]
    D --> J[Developer assignment<br/>expertise + least workload]
    H --> J
    I --> J
    F --> J
    J --> K[Triage result with reasons<br/>module, severity, SLA,<br/>duplicate verdict, assignee]
    K --> L[(SQLite database)]
    L --> M[Dashboard queue<br/>search, filter, status update]
```

### Request Sequence

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant BE as FastAPI Backend
    participant ML as ML Engine (ml/)
    participant DB as SQLite
    User->>FE: Enter bug title + description
    FE->>BE: POST /api/triage (preview)
    BE->>DB: Load past bugs + developers
    BE->>ML: triage(title, description, past_bugs, developers)
    ML-->>BE: module, severity, duplicate, assignee, reasons
    BE-->>FE: Triage result JSON
    FE-->>User: Show result panel
    User->>FE: Confirm "Triage & assign"
    FE->>BE: POST /api/bugs
    BE->>DB: Save bug with status Open
    BE-->>FE: Saved bug
    FE-->>User: Bug appears in dashboard queue
```

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph Frontend["Frontend — React + Vite (port 5173)"]
        UI[Dashboard / Queue]
        FORM[New Bug Form]
        RESULT[Triage Result Panel]
    end
    subgraph Backend["Backend — FastAPI (port 8000)"]
        API[REST API<br/>5 endpoints]
        ADAPTER[triage_engine.py<br/>ML adapter]
    end
    subgraph ML["ML — Python + scikit-learn"]
        NLP[NLP preprocessing]
        CLF[Module + Severity classifiers]
        DUP[Duplicate detection]
        ASSIGN[Assignment logic]
    end
    DB[(SQLite<br/>bugs + developers)]
    UI --> API
    FORM --> API
    API --> RESULT
    API --> ADAPTER
    ADAPTER --> NLP
    NLP --> CLF
    NLP --> DUP
    CLF --> ASSIGN
    DUP --> ASSIGN
    API <--> DB
    ADAPTER -.->|past bugs + workload| DB
```

There is **no separate ML server**. The backend imports the ML engine as a Python function:

```python
from ml.src.engine import triage
result = triage(title, description, past_bugs, developers)
```

If the ML engine cannot be imported, the backend falls back to a clearly labelled mock engine (`engine: "mock"` in every response), so mock output is never presented as real ML accuracy.

## 🧠 NLP + ML Pipeline

```mermaid
flowchart TD
    A[Raw bug text] --> B[Lowercase]
    B --> C[Tokenization]
    C --> D[Stopword removal]
    D --> E[Light stemming<br/>crashing → crash]
    E --> F[Unigrams + bigrams<br/>payment, payment failed]
    F --> G[TF-IDF weighting<br/>rare important words<br/>like UPI, OTP, deducted<br/>get higher weight]
    G --> H1[Multinomial<br/>Naive Bayes]
    G --> H2[Logistic<br/>Regression]
    H1 --> I{Compare accuracy<br/>on held-out scenarios}
    H2 --> I
    I --> J[Keep the better model<br/>for each task]
```

**Training approach**

- Dataset: **288 labelled bug reports**, hand-written for this project (synthetic, not real company data)
- Balanced: 6 modules × 4 severity levels
- Evaluation: whole scenarios held out — train 216, test 72 — so test bug wordings were never seen in training
- Both Naive Bayes and Logistic Regression are trained for module and severity; the better one is kept for each task and retrained on all 288 reports

## 🧩 Modules and Severity

| Module | Example bugs |
|---|---|
| Authentication | Login crash, OTP not received, session expiry |
| Payment | UPI failure, money deducted, refund delay |
| Database | Slow query, data not saved, connection timeout |
| User Interface | Button overlap, layout break, dark mode glitch |
| API / Backend | 500 error, timeout, wrong response data |
| Notifications | Email not sent, push notification missing |

| Severity | Meaning | Fix within (SLA) |
|---|---|---|
| 🔴 Critical | Money/data loss, security issue, all users blocked | 4 hours |
| 🟠 High | Major feature broken for many users | 24 hours |
| 🟡 Medium | Feature works with a workaround | 72 hours |
| 🟢 Low | Cosmetic or minor issue | 168 hours |

A **severity safety check** escalates the ML prediction when impact phrases appear (money deducted, data loss, security, crash, payment failure, all users affected), so critical bugs are never under-rated.

## 🔍 Duplicate Detection

```mermaid
flowchart TD
    A[New bug TF-IDF vector] --> B[Cosine similarity<br/>against every past bug]
    B --> C{Highest similarity}
    C -- "≥ 0.55" --> D[Likely duplicate<br/>link to original bug]
    C -- "0.35 – 0.55" --> E[Similar bug exists<br/>show for review]
    C -- "< 0.35" --> F[New bug]
```

## 👥 Developer Assignment

```mermaid
flowchart TD
    A[Predicted module] --> B[Find developers<br/>with that expertise]
    B --> C[Primary experts<br/>rank above cross-trained]
    C --> D[Pick the one with<br/>least open workload]
    D --> E[Assign + show reason]
```

## 🔌 API Reference

Base URL: `http://localhost:8000`

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/triage` | Preview triage decision without saving |
| `POST` | `/api/bugs` | Triage and save the bug |
| `GET` | `/api/bugs` | Bug list + dashboard stats |
| `POST` | `/api/bugs/{id}/status` | Change status: Open → In Progress → Resolved / Duplicate |
| `GET` | `/api/model` | Model algorithm, dataset size, accuracy |

Example request:

```json
POST /api/triage
{
  "title": "Checkout payment fails after entering card details",
  "description": "Payment failed, transaction pending, money deducted for some users, nobody can complete purchase.",
  "reporter": "QA Team"
}
```

Example response (shortened):

```json
{
  "module": "Payment",
  "module_confidence": 0.97,
  "severity": "Critical",
  "severity_reasons": ["money deducted", "all users affected"],
  "sla_hours": 4,
  "duplicate": { "verdict": "new", "similarity": 0.21 },
  "team": "Payments Team",
  "assignment_reason": "Payment expert with least open workload",
  "engine": "ml"
}
```

## 🗄️ Database Design

```mermaid
erDiagram
    BUGS {
        int id PK
        string title
        string description
        string reporter
        string module
        float module_confidence
        string severity
        int sla_hours
        string duplicate_verdict
        string assigned_to
        string team
        string status
        datetime created_at
    }
    DEVELOPERS {
        int id PK
        string name
        string team
        string expertise
    }
    DEVELOPERS ||--o{ BUGS : "assigned to"
```

## ▶ How to Run

### One click (Windows)

```bat
git clone https://github.com/sourabhitagi/TriageFlow.git
cd TriageFlow
run-all.bat
```

Then open **http://localhost:5173**. Keep both CMD windows open — they are the backend and frontend servers.

### Manual

Backend:

```bash
cd backend
python -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

Retrain the ML models (optional):

```bash
python -m ml.train
python -m unittest tests.test_ml -v
```

**Requirements:** Python 3.10+, Node.js LTS.

## 🎬 Demo Scenarios

| # | Bug report | Expected result |
|---|---|---|
| 1 | "Checkout payment fails, money deducted, nobody can purchase" | Payment · Critical · Payments Team |
| 2 | "App crashes on login after entering correct password" | Authentication · duplicate of the known login-crash bug |
| 3 | "Submit button overlaps text on mobile screen" | User Interface · Low · Web Team |

## 📊 Model Results

Held-out test: 72 reports from scenarios never used in training.

| Task | Naive Bayes | Logistic Regression | Selected |
|---|---|---|---|
| Module | 83.3% | **88.9%** | Logistic Regression |
| Severity | **100%** | 100% | Naive Bayes |

> Honest note: the dataset is synthetic and severity wording is explicit, so severity accuracy is perfect on this test. Real company bug data would give lower accuracy. The module result (88.9% on unseen scenarios) is the more realistic number.

## 📁 Project Structure

```text
TriageFlow/
├── frontend/          # React + Vite dashboard (Shrihari)
│   └── src/           # App, API client, styles
├── backend/           # FastAPI + SQLite API (Shrihari)
│   ├── main.py        # 5 REST endpoints
│   ├── database.py    # SQLite layer
│   └── triage_engine.py  # Adapter to the ML engine
├── ml/                # NLP + ML engine (Sourabh)
│   ├── train.py       # Train + evaluate models
│   ├── model.joblib   # Trained model
│   ├── metrics.json   # Accuracy report
│   └── src/
│       ├── preprocess.py  # NLP cleaning
│       ├── dataset.py     # 288 labelled reports
│       ├── classifier.py  # NB vs LR training
│       ├── duplicates.py  # Cosine similarity
│       ├── assignment.py  # Expertise + workload
│       └── engine.py      # triage() entry point
├── data/raw/          # training_bugs.csv
├── tests/             # ML tests
├── run-all.bat        # Start backend + frontend
├── run-backend.bat
└── run-frontend.bat
```

## 🤝 Team and Ownership

| Member | Owns | Work |
|---|---|---|
| **Sourabh Itagi** | `ml/` + `data/` | NLP preprocessing, dataset, model training/evaluation, duplicate detection, assignment logic |
| **Shrihari Rodda** | `backend/` + `frontend/` | FastAPI endpoints, SQLite database, React dashboard, API integration |

Branches: `main` (always runnable) · `sourabh-ml` · `shrihari-app`

## 🧪 Testing

- ML tests: `python -m unittest tests.test_ml -v` — 8 tests (preprocessing, module/severity prediction, duplicate detection, assignment, probabilities)
- API tests: in `backend/tests/`

## 🔭 Limitations and Future Work

- Dataset is synthetic (288 reports); real bug-tracker data would improve and better test the models
- English bug reports only
- No login/auth — out of scope for this version
- Future: larger real dataset, transformer embeddings, auto-comments on the bug tracker, analytics on triage accuracy over time

---

*Built as a two-member student project demonstrating classical NLP + ML applied to a real software-engineering workflow.*

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0891b2,50:155e75,100:0f172a&height=120&section=footer" width="100%" alt="footer" />

**TriageFlow** · Sourabh Itagi × Shrihari Rodda · NLP + ML Bug Triage

</div>
