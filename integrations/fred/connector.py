"""FRED + ALFRED - https://fred.stlouisfed.org/docs/api/fred/
Free key; 120 requests/minute (we use 100). Licensing: FRED terms allow free
non-commercial/personal/educational use; copyrighted third-party series need
owner permission for commercial use -> registry status RESTRICTED.

Point-in-time: plain observations return the LATEST revision. Backtests must use
ALFRED vintages via realtime_start/realtime_end."""

from __future__ import annotations

from integrations.common.env import env
from integrations.common.http import ApiClient
from integrations.common.ratelimit import RateLimiter
from integrations.common.result import CheckResult

CONFIG = {
    "name": "fred",
    "base_url": "https://api.stlouisfed.org/fred",
    "env_vars": ["FRED_API_KEY"],
    "rate_limit": {"calls": 120, "period_s": 60},
    "use_limiter": {"calls": 100, "period_s": 60},
    "licensing": "RESTRICTED: non-commercial terms; third-party series copyright",
}
STARTER_SERIES = {
    "fed_funds_effective": "DFF",
    "cpi_all_items": "CPIAUCSL",
    "core_pce": "PCEPILFE",
    "nonfarm_payrolls": "PAYEMS",
    "unemployment_rate": "UNRATE",
    "gdp": "GDP",
    "treasury_2y": "DGS2",
    "treasury_10y": "DGS10",
    "yield_curve_10y2y": "T10Y2Y",
}
_LIMITER = RateLimiter(100, 60)


def get(path: str, **params):
    with ApiClient("fred", CONFIG["base_url"], _LIMITER) as c:
        return c.get(path, params={**params, "api_key": env("FRED_API_KEY"), "file_type": "json"})


def observations(series_id: str, start: str | None = None, end: str | None = None):
    """Latest-vintage observations (NOT point-in-time)."""
    return get(
        "/series/observations",
        series_id=series_id,
        observation_start=start or "1776-07-04",
        observation_end=end or "9999-12-31",
    )


def observations_as_of(series_id: str, as_of: str, start: str | None = None):
    """ALFRED: values exactly as known on `as_of` (YYYY-MM-DD)."""
    return get(
        "/series/observations",
        series_id=series_id,
        realtime_start=as_of,
        realtime_end=as_of,
        observation_start=start or "1776-07-04",
    )


def all_vintages(series_id: str):
    """ALFRED: every revision; each row carries realtime_start/realtime_end."""
    return get(
        "/series/observations", series_id=series_id, realtime_start="1776-07-04", realtime_end="9999-12-31"
    )


def vintage_dates(series_id: str):
    return get("/series/vintagedates", series_id=series_id)


def release_dates(release_id: int):
    return get("/release/dates", release_id=release_id, include_release_dates_with_no_data="true")


def check() -> CheckResult:
    if not env("FRED_API_KEY"):
        return CheckResult("FRED", "waiting_for_credentials", "Set FRED_API_KEY in .env")
    r = get("/series", series_id="GDP")
    if r.status_code == 200:
        return CheckResult("FRED", "ok", "key valid - RESTRICTED licensing (non-commercial)")
    return CheckResult("FRED", "failed", f"HTTP {r.status_code}")
