"""Financial sentiment with fallback chain: FinBERT (local) -> Ollama (local) -> rules.
Lazy-loads models; never downloads (use models.download first)."""

from __future__ import annotations

import json
import os
import time
from functools import lru_cache

from models.inference_log import log_inference
from models.schemas import SentimentResult

POS = {"beat", "beats", "record", "raises", "upgrade", "growth", "surge", "profit", "strong"}
NEG = {"miss", "misses", "cut", "cuts", "downgrade", "loss", "plunge", "weak", "lawsuit", "recall"}


def rules_sentiment(text: str) -> SentimentResult:
    words = {w.strip(".,!?;:").lower() for w in text.split()}
    p, n = len(words & POS), len(words & NEG)
    label = "positive" if p > n else "negative" if n > p else "neutral"
    return SentimentResult(label=label, score=0.5 if label == "neutral" else 0.6, model_id="rules-v1")


@lru_cache(maxsize=1)
def _finbert():
    # Offline flags MUST be set before importing transformers/huggingface_hub.
    os.environ["HF_HUB_OFFLINE"] = "1"  # never download implicitly - use `python -m models.download finbert`
    os.environ["TRANSFORMERS_OFFLINE"] = "1"
    from transformers import pipeline

    model_id = os.getenv("FINBERT_MODEL_ID", "ProsusAI/finbert")
    return pipeline("text-classification", model=model_id, model_kwargs={"local_files_only": True})


def finbert_sentiment(text: str) -> SentimentResult:
    out = _finbert()(text[:2000], truncation=True)[0]
    return SentimentResult(label=out["label"].lower(), score=float(out["score"]), model_id="finbert")


def ollama_sentiment(text: str) -> SentimentResult:
    import ollama

    prompt = open(os.path.join(os.path.dirname(__file__), "prompts", "sentiment.md"), encoding="utf-8").read()
    resp = ollama.Client(host=os.getenv("OLLAMA_HOST", "http://127.0.0.1:11434")).generate(
        model=os.getenv("OLLAMA_MODEL", "llama3.2:3b"),
        prompt=prompt.replace("{{TEXT}}", text[:2000]),
        format="json",
        options={"temperature": 0},
    )
    data = json.loads(resp["response"])
    return SentimentResult(label=data["label"], score=float(data["score"]), model_id="ollama")


def classify(text: str) -> SentimentResult:
    for fn in (finbert_sentiment, ollama_sentiment, rules_sentiment):
        started = time.perf_counter()
        try:
            res = fn(text)
            log_inference(res.model_id, "see models/weights/manifest.json", text, res.model_dump(), started)
            return res
        except Exception:  # noqa: BLE001,S112 - fall through to next model
            continue
    raise RuntimeError("unreachable: rules fallback never fails")
