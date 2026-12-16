"""Evaluate a sentiment model on a labelled CSV (columns: text,label).
  python -m models.eval.evaluate_sentiment models/eval/sample_labels.csv --model rules
Logs metrics to MLflow if installed (file:./mlruns)."""

from __future__ import annotations

import argparse
import csv
import random

from models import sentiment

MODELS = {
    "rules": sentiment.rules_sentiment,
    "finbert": sentiment.finbert_sentiment,
    "ollama": sentiment.ollama_sentiment,
}


def evaluate(path: str, model: str, seed: int = 42) -> dict:
    random.seed(seed)
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    fn = MODELS[model]
    correct = 0
    confusion: dict[tuple[str, str], int] = {}
    for r in rows:
        pred = fn(r["text"]).label
        correct += pred == r["label"]
        confusion[(r["label"], pred)] = confusion.get((r["label"], pred), 0) + 1
    metrics = {"model": model, "n": len(rows), "accuracy": round(correct / max(len(rows), 1), 3)}
    try:
        import os

        os.environ.setdefault("MLFLOW_DISABLE_TELEMETRY", "true")  # never phone home
        os.environ.setdefault("DO_NOT_TRACK", "1")
        import mlflow

        mlflow.set_tracking_uri(os.getenv("MLFLOW_TRACKING_URI", "sqlite:///mlflow.db"))

        with mlflow.start_run(run_name=f"sentiment-{model}"):
            mlflow.log_params({"model": model, "dataset": path, "seed": seed})
            mlflow.log_metric("accuracy", metrics["accuracy"])
    except ImportError:
        pass
    metrics["confusion"] = {f"{k[0]}->{k[1]}": v for k, v in confusion.items()}
    return metrics


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("csv")
    ap.add_argument("--model", default="rules", choices=list(MODELS))
    a = ap.parse_args()
    print(evaluate(a.csv, a.model))
