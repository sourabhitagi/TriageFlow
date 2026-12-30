"""Duplicate detection: TF-IDF + cosine similarity vs past bug reports."""
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from .preprocess import tokenize

DUPLICATE_THRESHOLD = 0.55
SIMILAR_THRESHOLD = 0.35


def find_similar(title: str, description: str, past_bugs: list[dict],
                 top_n: int = 3) -> list[dict]:
    """Return the most similar past bugs with similarity scores (0-1)."""
    if not past_bugs:
        return []
    docs = [f"{b['title']}. {b.get('description', '')}" for b in past_bugs]
    vectorizer = TfidfVectorizer(
        tokenizer=tokenize, token_pattern=None,
        ngram_range=(1, 2), sublinear_tf=True)
    matrix = vectorizer.fit_transform(docs + [f"{title}. {description}"])
    scores = cosine_similarity(matrix[-1], matrix[:-1])[0]

    ranked = sorted(zip(past_bugs, scores), key=lambda pair: pair[1],
                    reverse=True)[:top_n]
    return [{
        "id": bug["id"], "title": bug["title"],
        "module": bug.get("module"), "severity": bug.get("severity"),
        "status": bug.get("status", "Open"),
        "similarity": round(float(score), 2),
    } for bug, score in ranked if score >= 0.18]


def duplicate_verdict(similar: list[dict]) -> dict:
    top = similar[0]["similarity"] if similar else 0.0
    if top >= DUPLICATE_THRESHOLD:
        return {"is_duplicate": True, "level": "Likely duplicate",
                "of": similar[0]["id"], "similarity": top}
    if top >= SIMILAR_THRESHOLD:
        return {"is_duplicate": False, "level": "Similar bug exists",
                "of": similar[0]["id"], "similarity": top}
    return {"is_duplicate": False, "level": "New bug",
            "of": None, "similarity": top}
