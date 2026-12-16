"""Duplicate detection by normalised canonical URL and content hash."""

from __future__ import annotations

from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

TRACKING_PARAMS = {
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "gclid",
    "fbclid",
    "ref",
}


def normalise_url(url: str) -> str:
    p = urlsplit(url.strip())
    q = urlencode(sorted((k, v) for k, v in parse_qsl(p.query) if k.lower() not in TRACKING_PARAMS))
    return urlunsplit((p.scheme.lower(), (p.hostname or "").lower(), p.path.rstrip("/") or "/", q, ""))


class Deduper:
    def __init__(self):
        self.urls: set[str] = set()
        self.hashes: set[str] = set()

    def is_duplicate(self, url: str, canonical: str | None, chash: str | None) -> bool:
        key = normalise_url(canonical or url)
        dup = key in self.urls or (chash is not None and chash in self.hashes)
        self.urls.add(key)
        if chash:
            self.hashes.add(chash)
        return dup
