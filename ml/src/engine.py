"""Triage engine: the one function the backend calls.

    from ml.src.engine import triage
    result = triage(title, description, past_bugs, developers)

Returns the API-contract dict: module, severity, duplicate verdict,
assigned developer, SLA, reasons, and ML details.
"""
from .assignment import SLA_HOURS, assign_developer, final_severity, impact_score
from .classifier import BugClassifier
from .duplicates import duplicate_verdict, find_similar
from .preprocess import tokenize
from .sample_bugs import sample_past_bugs

_CLASSIFIER = None


def _classifier() -> BugClassifier:
    global _CLASSIFIER
    if _CLASSIFIER is None:
        _CLASSIFIER = BugClassifier()
    return _CLASSIFIER


def triage(title: str, description: str, past_bugs=None,
           developers=None) -> dict:
    text = f"{title}. {description}"
    if past_bugs is None:
        past_bugs = sample_past_bugs()

    ml = _classifier().predict(text)
    module = ml["module"]["prediction"]

    impact = impact_score(text)
    severity = final_severity(ml["severity"]["prediction"], impact)

    similar = find_similar(title, description, past_bugs)
    duplicate = duplicate_verdict(similar)

    developer = assign_developer(module, severity, developers)
    priority = round(impact["score"] * 0.8
                     + ml["module"]["confidence"] * 10
                     + (10 if duplicate["is_duplicate"] else 0), 1)

    return {
        "module": module,
        "module_confidence": ml["module"]["confidence"],
        "severity": severity,
        "severity_score": impact["score"],
        "severity_reasons": impact["reasons"],
        "sla_hours": SLA_HOURS[severity],
        "duplicate": duplicate,
        "similar_bugs": similar,
        "assigned_to": developer["name"],
        "team": developer["team"],
        "assignment_reason": developer["reason"],
        "priority_score": priority,
        "ml": {
            "module_model": ml["module"]["model"],
            "severity_model": ml["severity"]["model"],
            "module_probabilities": ml["module"]["probabilities"],
            "severity_probabilities": ml["severity"]["probabilities"],
            "ml_severity": ml["severity"]["prediction"],
            "nlp_tokens": tokenize(text)[:20],
            "training": {
                "dataset_size": ml["metrics"]["dataset_size"],
                "test_size": ml["metrics"]["test_size"],
                "module_accuracy": ml["metrics"]["module"]["test_accuracy"],
                "severity_accuracy": ml["metrics"]["severity"]["test_accuracy"],
            },
        },
    }
