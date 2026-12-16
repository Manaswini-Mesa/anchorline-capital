"""Explicit, verified model download. Never runs automatically.

  python -m models.download finbert   # ~440 MB into HF cache (HF_HOME)
  python -m models.download spacy     # en_core_web_sm ~13 MB

After download, files are hashed and recorded in models/weights/manifest.json so
later runs can verify integrity (model versioning / reproducibility)."""

from __future__ import annotations

import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

from models.registry import ROOT, load

MANIFEST = ROOT / "models" / "weights" / "manifest.json"


def _free_gb(path: Path) -> float:
    return shutil.disk_usage(path).free / 1e9


def _record(entry: dict) -> None:
    data = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    data[entry["id"]] = entry
    MANIFEST.write_text(json.dumps(data, indent=2))


def finbert() -> dict:
    cfg = load()["sentiment"]["primary"]
    if _free_gb(ROOT) < 2:
        raise SystemExit("Less than 2 GB free - not downloading FinBERT.")
    from huggingface_hub import snapshot_download

    path = Path(
        snapshot_download(
            cfg["repo"],
            revision=cfg["revision"],
            allow_patterns=["*.json", "*.txt", "*.bin", "*.safetensors"],
        )
    )
    hashes = {p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in path.iterdir() if p.is_file()}
    entry = {
        "id": "finbert",
        "repo": cfg["repo"],
        "revision": cfg["revision"],
        "path": str(path),
        "sha256": hashes,
        "downloaded_at": datetime.now(timezone.utc).isoformat(),
    }
    _record(entry)
    return entry


def verify(model_id: str) -> bool:
    data = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    e = data.get(model_id)
    if not e:
        return False
    p = Path(e["path"])
    return all(
        (p / n).exists() and hashlib.sha256((p / n).read_bytes()).hexdigest() == h
        for n, h in e["sha256"].items()
    )


def spacy_small() -> None:
    import subprocess

    subprocess.check_call([sys.executable, "-m", "spacy", "download", load()["nlp"]["spacy_model"]])  # noqa: S603


if __name__ == "__main__":
    what = sys.argv[1] if len(sys.argv) > 1 else ""
    if what == "finbert":
        print(json.dumps(finbert(), indent=2)[:400], "\nverified:", verify("finbert"))
    elif what == "spacy":
        spacy_small()
    else:
        raise SystemExit("usage: python -m models.download [finbert|spacy]")
