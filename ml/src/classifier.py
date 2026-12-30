"""ML classifiers: module prediction and severity prediction.

For each task we train two models on TF-IDF features and keep the
better one based on accuracy on held-out bug scenarios (wordings the
model has never seen during training):
  - Multinomial Naive Bayes
  - Logistic Regression
"""
import json
import random
from collections import defaultdict
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import Pipeline

from .dataset import generate_dataset
from .preprocess import tokenize

ML_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = ML_DIR / "model.joblib"
METRICS_PATH = ML_DIR / "metrics.json"


def make_pipeline(model) -> Pipeline:
    """NLP + TF-IDF (unigrams + bigrams) + classifier, as one pipeline."""
    return Pipeline([
        ("tfidf", TfidfVectorizer(
            tokenizer=tokenize, token_pattern=None,
            ngram_range=(1, 2), min_df=2, sublinear_tf=True)),
        ("clf", model),
    ])


def candidate_models() -> dict:
    return {
        "Naive Bayes": MultinomialNB(alpha=0.1),
        "Logistic Regression": LogisticRegression(max_iter=1000, C=4.0),
    }


def split_by_scenario(records, test_fraction=0.25, seed=42):
    """Hold out whole scenarios so test wording is unseen in training."""
    by_module = defaultdict(list)
    for scenario in sorted({r["scenario_id"] for r in records}):
        by_module[scenario.rsplit("-", 1)[0]].append(scenario)
    rng = random.Random(seed)
    test_scenarios = set()
    for scenarios in by_module.values():
        rng.shuffle(scenarios)
        k = max(1, round(len(scenarios) * test_fraction))
        test_scenarios.update(scenarios[:k])
    train = [r for r in records if r["scenario_id"] not in test_scenarios]
    test = [r for r in records if r["scenario_id"] in test_scenarios]
    return train, test


def _texts(records):
    return [f"{r['title']}. {r['description']}" for r in records]


def train_all(records=None) -> dict:
    """Train, compare, select best per task, retrain on all data, save."""
    records = records or generate_dataset()
    train, test = split_by_scenario(records)

    metrics = {
        "dataset_size": len(records),
        "train_size": len(train),
        "test_size": len(test),
        "split": "held-out scenarios (unseen bug wordings)",
    }
    bundle = {}
    for task in ("module", "severity"):
        scores = {}
        for name, model in candidate_models().items():
            pipe = make_pipeline(model)
            pipe.fit(_texts(train), [r[task] for r in train])
            predicted = pipe.predict(_texts(test))
            scores[name] = round(
                accuracy_score([r[task] for r in test], predicted), 4)
        best_name = max(scores, key=scores.get)
        metrics[task] = {"scores": scores, "chosen": best_name,
                         "test_accuracy": scores[best_name]}

        # Retrain the winning model type on ALL data for the live system.
        # The accuracy above remains the honest held-out number.
        final_pipe = make_pipeline(candidate_models()[best_name])
        final_pipe.fit(_texts(records), [r[task] for r in records])
        bundle[task] = {"model_name": best_name, "pipeline": final_pipe}

    bundle["metrics"] = metrics
    joblib.dump(bundle, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return metrics


class BugClassifier:
    """Loads the trained bundle and predicts with probabilities."""

    def __init__(self, bundle=None):
        if bundle is None:
            if MODEL_PATH.exists():
                bundle = joblib.load(MODEL_PATH)
            else:
                train_all()
                bundle = joblib.load(MODEL_PATH)
        self.bundle = bundle
        self.metrics = bundle["metrics"]

    def predict(self, text: str) -> dict:
        output = {"metrics": self.metrics}
        for task in ("module", "severity"):
            entry = self.bundle[task]
            pipe = entry["pipeline"]
            probabilities = pipe.predict_proba([text])[0]
            ranked = sorted(zip(pipe.classes_, probabilities),
                            key=lambda pair: pair[1], reverse=True)
            output[task] = {
                "model": entry["model_name"],
                "prediction": ranked[0][0],
                "confidence": round(float(ranked[0][1]), 3),
                "probabilities": {c: round(float(p), 3) for c, p in ranked},
            }
        return output
