"""Append-only inference log (model, version, input hash, output, latency)."""

from __future__ import annotations

import hashlib
import json
import time
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / "data" / "reports" / "inference.jsonl"


def log_inference(model_id: str, model_version: str, prompt: str, output: dict, started: float) -> None:
    LOG.parent.mkdir(parents=True, exist_ok=True)
    rec = {
        "at": datetime.now(timezone.utc).isoformat(),
        "model_id": model_id,
        "model_version": model_version,
        "input_sha256": hashlib.sha256(prompt.encode()).hexdigest(),
        "output": output,
        "latency_ms": round((time.perf_counter() - started) * 1000, 1),
    }
    with LOG.open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec) + "\n")
