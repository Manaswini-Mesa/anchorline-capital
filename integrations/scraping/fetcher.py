"""Polite fetcher: allowlist + terms gate, robots.txt, per-domain rate limit,
timeouts, retries with exponential backoff (tenacity), HTTP caching with
conditional requests, error logging and source-health tracking.

It NEVER sends cookies or credentials, never solves CAPTCHAs, and never retries
around 401/402/403/451 or paywall/login markers - it stops and reports."""

from __future__ import annotations

import logging
from dataclasses import dataclass
from datetime import datetime, timezone
from urllib.parse import urlsplit

import httpx
from tenacity import retry, retry_if_exception_type, stop_after_attempt, wait_exponential

from integrations.common.ratelimit import RateLimiter
from integrations.scraping.cache import HttpCache
from integrations.scraping.health import SourceHealth
from integrations.scraping.policy import PolicyViolation, SourcePolicy, looks_access_controlled

log = logging.getLogger("scraping")


class TransientError(Exception):
    pass


@dataclass
class FetchResult:
    url: str
    status: int
    body: str | None
    fetched_at: str
    from_cache: bool = False


class PoliteFetcher:
    def __init__(
        self,
        policy: SourcePolicy,
        cache: HttpCache | None = None,
        health: SourceHealth | None = None,
        transport: httpx.BaseTransport | None = None,
    ):
        self.policy = policy
        self.cache = cache or HttpCache()
        self.health = health or SourceHealth()
        self._limiters: dict[str, RateLimiter] = {}
        self._client = httpx.Client(
            timeout=float(policy.defaults.get("timeout_seconds", 20)),
            headers={"User-Agent": policy.defaults.get("user_agent", "AnchorlineCapitalBot/0.1")},
            follow_redirects=True,
            transport=transport,
        )

    def _limiter(self, host: str, src: dict) -> RateLimiter:
        if host not in self._limiters:
            interval = float(self.policy.setting(src, "min_interval_seconds") or 2.0)
            self._limiters[host] = RateLimiter(1, 0.001, interval)
        return self._limiters[host]

    def _robots(self, url: str) -> str | None:
        p = urlsplit(url)
        try:
            r = self._client.get(f"{p.scheme}://{p.netloc}/robots.txt")
        except httpx.HTTPError:
            return None
        if r.status_code == 200:
            return r.text
        return "" if r.status_code == 404 else None  # 404 = no rules; anything else = unknown -> disallow

    def fetch(self, url: str) -> FetchResult:
        src = self.policy.source_for(url)  # raises PolicyViolation
        host = urlsplit(url).hostname or ""
        robots = self._robots(url)
        if robots is None or not self.policy.robots_allows(url, robots):
            self.health.record(host, False, "robots.txt disallows or unreadable")
            raise PolicyViolation(f"robots.txt disallows {url} (or could not be read)")
        self._limiter(host, src).wait()
        try:
            res = self._get(url)
        except Exception as e:
            self.health.record(host, False, type(e).__name__)
            log.warning("fetch failed %s: %s", host, type(e).__name__)
            raise
        self.health.record(host, True)
        return res

    @retry(
        retry=retry_if_exception_type(TransientError),
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=1, min=1, max=30),
        reraise=True,
    )
    def _get(self, url: str) -> FetchResult:
        now = datetime.now(timezone.utc).isoformat()
        r = self._client.get(url, headers=self.cache.validators(url))
        if r.status_code == 304:
            cached = self.cache.get(url) or {}
            return FetchResult(url, 304, cached.get("body"), now, from_cache=True)
        if r.status_code in (429, 500, 502, 503, 504):
            raise TransientError(f"HTTP {r.status_code}")
        if looks_access_controlled(r.status_code, r.text):
            raise PolicyViolation(f"{url} is access-controlled (HTTP {r.status_code}); not bypassing")
        r.raise_for_status()
        self.cache.put(url, r.text, r.headers.get("ETag"), r.headers.get("Last-Modified"), now)
        return FetchResult(url, r.status_code, r.text, now)
