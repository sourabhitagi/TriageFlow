# ML Engine - Owner: Sourabh

NLP + ML core of TriageFlow. No LLM API: models are trained by us.

## Pipeline

Bug text -> NLP preprocessing (tokenize, stopwords, stemming)
-> TF-IDF (unigrams + bigrams) -> ML classifiers predict module and
severity -> duplicate check (cosine similarity) -> developer
assignment (expertise + workload).

## Models

Naive Bayes and Logistic Regression are both trained for each task;
the one with better accuracy on held-out bug scenarios is kept.
See `metrics.json` after training.

## Files

| File | Purpose |
|---|---|
| `train.py` | Train + evaluate + save model (`python -m ml.train`) |
| `src/preprocess.py` | NLP: tokenization, stopwords, stemming |
| `src/dataset.py` | Labeled training data (synthetic, hand-written) |
| `src/classifier.py` | TF-IDF + Naive Bayes / Logistic Regression |
| `src/duplicates.py` | Duplicate detection via cosine similarity |
| `src/assignment.py` | Developer assignment + severity safety check |
| `src/engine.py` | `triage()` - the one function the backend calls |
| `src/sample_bugs.py` | Sample past bugs for demo/tests |
| `model.joblib` | Trained model bundle (generated) |
| `metrics.json` | Accuracy results (generated) |

## Run

```bash
pip install -r ml/requirements.txt
python -m ml.train
python -m unittest tests.test_ml -v
```
