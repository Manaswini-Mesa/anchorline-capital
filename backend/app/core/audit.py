"""Append-only, hash-chained audit log (JSON Lines).

Every future decision/trade/config change must call `audit_event`. Each line
contains the SHA-256 of the previous line, so any edit or deletion breaks the
chain and `verify_chain` reports it. Secrets are redacted before writing."""

from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path

from .config import ROOT_DIR
from .logging import redact

AUDIT_DIR = Path(ROOT_DIR) / "audit"
GENESIS = "0" * 64


def _file() -> Path:
    AUDIT_DIR.mkdir(exist_ok=True)
    return AUDIT_DIR / f"audit-{datetime.now(timezone.utc):%Y-%m}.jsonl"


def _last_hash(path: Path) -> str:
    if not path.exists() or path.stat().st_size == 0:
        return GENESIS
    last = path.read_text(encoding="utf-8").strip().splitlines()[-1]
    return hashlib.sha256(last.encode()).hexdigest()


def audit_event(
    actor: str, action: str, subject: str, details: dict | None = None, path: Path | None = None
) -> dict:
    path = path or _file()
    rec = {
        "ts": datetime.now(timezone.utc).isoformat(),
        "actor": actor,
        "action": action,
        "subject": subject,
        "details": json.loads(redact(json.dumps(details or {}, default=str))),
        "prev_hash": _last_hash(path),
    }
    with path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec, sort_keys=True) + "\n")
    return rec


def verify_chain(path: Path) -> tuple[bool, int | None]:
    """Returns (ok, first_bad_line_number)."""
    prev = GENESIS
    for i, line in enumerate(path.read_text(encoding="utf-8").splitlines(), start=1):
        if json.loads(line).get("prev_hash") != prev:
            return False, i
        prev = hashlib.sha256(line.encode()).hexdigest()
    return True, None
