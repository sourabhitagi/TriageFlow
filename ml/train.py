"""Train the ML models and save ml/model.joblib + ml/metrics.json.

Run from the repository root:  python -m ml.train
Also writes data/raw/training_bugs.csv so the labeled dataset can be
opened in Excel / shown during the demo.
"""
import csv
from pathlib import Path

from .src.classifier import train_all
from .src.dataset import generate_dataset

ROOT = Path(__file__).resolve().parent.parent


def main():
    records = generate_dataset()
    csv_path = ROOT / "data" / "raw" / "training_bugs.csv"
    csv_path.parent.mkdir(parents=True, exist_ok=True)
    with csv_path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(
            fh, fieldnames=["title", "description", "module", "severity"])
        writer.writeheader()
        for record in records:
            writer.writerow({k: record[k] for k in
                             ("title", "description", "module", "severity")})

    metrics = train_all(records)
    print(f"Dataset: {metrics['dataset_size']} labeled bug reports "
          f"(synthetic, hand-written for this project)")
    print(f"Train: {metrics['train_size']}  Test: {metrics['test_size']} "
          f"({metrics['split']})")
    for task in ("module", "severity"):
        info = metrics[task]
        scores = ", ".join(f"{name} {acc:.1%}"
                           for name, acc in info["scores"].items())
        print(f"{task.capitalize():9s} {scores}  -> using {info['chosen']}")
    print("Saved ml/model.joblib, ml/metrics.json, data/raw/training_bugs.csv")


if __name__ == "__main__":
    main()
