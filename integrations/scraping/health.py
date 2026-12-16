"""Per-source health tracking: success/failure counts, last error, last success."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HEALTH_FILE = ROOT / "data" / "reports" / "source_health.json"


class SourceHealth:
    def __init__(self, path: Path = HEALTH_FILE):
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.data = json.loads(path.read_text()) if path.exists() else {}

    def record(self, domain: str, ok: bool, detail: str = "") -> None:
        now = datetime.now(timezone.utc).isoformat()
        d = self.data.setdefault(
            domain, {"ok": 0, "fail": 0, "last_success": None, "last_error": None, "consecutive_failures": 0}
        )
        if ok:
            d["ok"] += 1
            d["last_success"] = now
            d["consecutive_failures"] = 0
        else:
            d["fail"] += 1
            d["consecutive_failures"] += 1
            d["last_error"] = {"at": now, "detail": detail[:300]}
        self.path.write_text(json.dumps(self.data, indent=2))

    def unhealthy(self, threshold: int = 3) -> list[str]:
        return [k for k, v in self.data.items() if v["consecutive_failures"] >= threshold]
