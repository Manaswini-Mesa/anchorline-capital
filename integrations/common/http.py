"""Shared HTTP client: rate limiting, retries with backoff on 429/5xx (honours
Retry-After), timeouts, quota metrics, and logging that never includes query strings."""

import logging
import random
import time
from typing import Any

import httpx

from .ratelimit import RateLimiter

log = logging.getLogger("integrations.http")
RETRY_STATUS = {429, 500, 502, 503, 504}


def _metric(source: str, status: str) -> None:
    try:
        from app.core.metrics import API_CALLS

        API_CALLS.labels(source=source, status=status).inc()
    except Exception:  # noqa: BLE001,S110 - metrics are best-effort
        pass


class ApiClient:
    def __init__(
        self,
        name: str,
        base_url: str,
        limiter: RateLimiter,
        headers: dict[str, str] | None = None,
        timeout: float = 20.0,
        max_retries: int = 3,
        transport: httpx.BaseTransport | None = None,
        retry_base_delay: float = 1.0,
    ):
        self.name, self.limiter, self.max_retries = name, limiter, max_retries
        self.retry_base_delay = retry_base_delay
        self._client = httpx.Client(
            base_url=base_url,
            headers=headers or {},
            timeout=timeout,
            follow_redirects=True,
            transport=transport,
        )

    def get(self, path: str, params: dict[str, Any] | None = None) -> httpx.Response:
        attempt = 0
        while True:
            self.limiter.wait()
            try:
                r = self._client.get(path, params=params)
            except httpx.TransportError as e:
                _metric(self.name, "transport_error")
                if attempt >= self.max_retries:
                    raise
                self._sleep(attempt, f"transport error {type(e).__name__}")
                attempt += 1
                continue
            _metric(self.name, str(r.status_code))
            log.debug("%s GET %s -> %s", self.name, path, r.status_code)  # path only, never the query
            if r.status_code in RETRY_STATUS and attempt < self.max_retries:
                ra = r.headers.get("Retry-After")
                self._sleep(attempt, f"HTTP {r.status_code}", float(ra) if ra and ra.isdigit() else None)
                attempt += 1
                continue
            return r

    def _sleep(self, attempt: int, why: str, fixed: float | None = None) -> None:
        backoff = self.retry_base_delay * (2**attempt) + random.random()  # noqa: S311
        delay = fixed if fixed is not None else min(60, backoff)
        log.warning("%s: %s - retrying in %.1fs", self.name, why, delay)
        time.sleep(delay)

    def close(self) -> None:
        self._client.close()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.close()
