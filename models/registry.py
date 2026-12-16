"""Loads configs/models.yaml and exposes model settings + fallback order."""

from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]


def load() -> dict:
    return yaml.safe_load((ROOT / "configs" / "models.yaml").read_text(encoding="utf-8"))


def fallback_chain(task: str) -> list[dict]:
    cfg = load()[task]
    return [cfg["primary"], cfg["fallback"]]
