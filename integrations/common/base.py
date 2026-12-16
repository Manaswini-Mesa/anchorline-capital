"""Generic REST connector used by every simple HTTP provider.

Auth styles: none | query (key in a query param) | header (custom header) | bearer.
Keys are read from env at call time and never logged (paths only are logged)."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

import httpx

from integrations.common.env import env
from integrations.common.http import ApiClient
from integrations.common.ratelimit import RateLimiter
from integrations.common.result import CheckResult


@dataclass
class RestConnector:
    id: str
    name: str
    base_url: str
    auth: str = "none"
    key_env: str | None = None
    key_optional: bool = False
    key_param: str = "api_key"
    calls: int = 60
    period: float = 60.0
    min_interval: float = 0.0
    health_path: str | None = None
    health_params: dict[str, Any] = field(default_factory=dict)
    restricted_note: str = ""
    check_retries: int = 0  # retries for check(); >0 for throttle-prone sources (GDELT)
    retry_base_delay: float = 1.0  # first backoff wait in seconds; doubles each retry
    _limiter: RateLimiter | None = field(default=None, init=False, repr=False)

    @property
    def limiter(self) -> RateLimiter:
        if self._limiter is None:
            self._limiter = RateLimiter(self.calls, self.period, self.min_interval)
        return self._limiter

    def has_key(self) -> bool:
        return self.key_env is None or self.key_optional or bool(env(self.key_env))

    def _auth(self) -> tuple[dict[str, str], dict[str, Any]]:
        key = env(self.key_env) if self.key_env else None
        if not key or self.auth == "none":
            return {}, {}
        if self.auth == "query":
            return {}, {self.key_param: key}
        if self.auth == "header":
            return {self.key_param: key}, {}
        if self.auth == "bearer":
            return {"Authorization": f"Bearer {key}"}, {}
        raise ValueError(f"unknown auth style {self.auth}")

    def client(self, transport: httpx.BaseTransport | None = None, max_retries: int = 3) -> ApiClient:
        headers, _ = self._auth()
        # Neutral agent. The SEC contact line (name + email) is sent only to SEC (sec_edgar/connector.py).
        headers.setdefault("User-Agent", "AnchorlineCapital/0.1 (research prototype)")
        return ApiClient(
            self.id,
            self.base_url,
            self.limiter,
            headers=headers,
            transport=transport,
            max_retries=max_retries,
            retry_base_delay=self.retry_base_delay,
        )

    def get(
        self, path: str, transport: httpx.BaseTransport | None = None, max_retries: int = 3, **params: Any
    ) -> httpx.Response:
        _, qp = self._auth()
        with self.client(transport, max_retries) as c:
            return c.get(path, params={**params, **qp})

    def check(self, transport: httpx.BaseTransport | None = None) -> CheckResult:
        if not self.has_key():
            return CheckResult(self.name, "waiting_for_credentials", f"Set {self.key_env} in .env")
        if not self.health_path:
            return CheckResult(self.name, "skipped", "template only (not set up)")
        try:
            r = self.get(
                self.health_path, transport=transport, max_retries=self.check_retries, **self.health_params
            )
        except httpx.HTTPError as e:
            return CheckResult(self.name, "failed", type(e).__name__)
        if r.status_code == 200:
            note = f" - {self.restricted_note}" if self.restricted_note else ""
            return CheckResult(self.name, "ok", f"reachable{note}")
        return CheckResult(self.name, "failed", f"HTTP {r.status_code}")
