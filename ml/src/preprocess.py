"""NLP preprocessing for bug reports.

Steps: lowercase -> tokenization -> stopword removal -> stemming.
Bigrams (word pairs like "payment_failed") are added by the TF-IDF
vectorizer's ngram_range=(1, 2) setting in classifier.py.
"""
import re

STOPWORDS = {
    "the", "a", "an", "is", "are", "was", "were", "to", "of", "in", "on",
    "for", "and", "or", "when", "after", "before", "with", "without",
    "i", "we", "it", "this", "that", "my", "our", "me", "us", "am",
    "be", "been", "has", "have", "had", "not", "no", "but", "if",
    "then", "than", "so", "very", "just", "also", "from", "at", "by",
}


def stem(word: str) -> str:
    """Very light stemming: crashing / crashed / crashes -> crash."""
    for suffix in ("ing", "edly", "ed", "es", "s"):
        if len(word) > 4 and word.endswith(suffix):
            return word[: -len(suffix)]
    return word


def tokenize(text: str) -> list[str]:
    """Split text into clean stemmed tokens (used as TF-IDF tokenizer)."""
    words = re.findall(r"[a-z0-9]+", (text or "").lower())
    return [stem(w) for w in words if w not in STOPWORDS and len(w) > 1]


def clean_text(text: str) -> str:
    return " ".join(tokenize(text))
