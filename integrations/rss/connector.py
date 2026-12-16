"""RSS/Atom reader. Only feeds on approved allowlist domains are fetched (policy gate)."""

from __future__ import annotations

import feedparser

from integrations.scraping.fetcher import PoliteFetcher
from integrations.scraping.policy import SourcePolicy


def parse_feed(body: str, url: str, first_seen_at: str | None) -> list[dict]:
    parsed = feedparser.parse(body)
    return [
        {
            "title": e.get("title"),
            "link": e.get("link"),
            "published": e.get("published") or e.get("updated"),
            "author": e.get("author"),
            "source_feed": url,
            "first_seen_at": first_seen_at,
        }
        for e in parsed.entries
    ]


def read_feed(url: str, fetcher: PoliteFetcher | None = None) -> list[dict]:
    fetcher = fetcher or PoliteFetcher(SourcePolicy.load())
    resp = fetcher.fetch(url)
    if resp.body is None:
        return []
    return parse_feed(resp.body, url, resp.fetched_at)
