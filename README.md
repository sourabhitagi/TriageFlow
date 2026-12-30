# TriageFlow

Software Bug Triage System using NLP and Machine Learning. Reads incoming
bug reports, predicts the affected module and severity, detects duplicate
reports, and assigns each bug to the appropriate developer.

## Repository layout

| Folder | Owner | Contents |
|---|---|---|
| ml/ | Sourabh | NLP preprocessing, dataset, model training, duplicate detection, assignment |
| data/ | Sourabh | Labeled bug report dataset |
| backend/ | Member 2 | FastAPI API and SQLite database |
| frontend/ | Member 2 | React dashboard |
| tests/ | Both | ML tests and API tests |
| docs/ | Both | Project documents |
| scripts/ | Both | Helper and seed scripts |

## Branches

- main - always runnable
- sourabh-ml - NLP and ML work
- member2-app - backend and frontend work
