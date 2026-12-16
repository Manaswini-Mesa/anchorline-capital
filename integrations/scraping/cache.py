"""On-disk HTTP cache storing body + validators (ETag / Last-Modified) for
conditional requests (If-None-Match / If-Modified-Since)."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CACHE_DIR = ROOT / "data" / "cache" / "http"


class HttpCache:
    def __init__(self, directory: Path = CACHE_DIR):
        self.dir = directory
        self.dir.mkdir(parents=True, exist_ok=True)

    def _path(self, url: str) -> Path:
        return self.dir / (hashlib.sha256(url.encode()).hexdigest() + ".json")

    def get(self, url: str) -> dict | None:
        p = self._path(url)
        return json.loads(p.read_text(encoding="utf-8")) if p.exists() else None

    def put(self, url: str, body: str, etag: str | None, last_modified: str | None, fetched_at: str) -> None:
        rec = {
            "url": url,
            "body": body,
            "etag": etag,
            "last_modified": last_modified,
            "fetched_at": fetched_at,
        }
        self._path(url).write_text(json.dumps(rec), encoding="utf-8")

    def validators(self, url: str) -> dict[str, str]:
        c = self.get(url) or {}
        h = {}
        if c.get("etag"):
            h["If-None-Match"] = c["etag"]
        if c.get("last_modified"):
            h["If-Modified-Since"] = c["last_modified"]
        return h
