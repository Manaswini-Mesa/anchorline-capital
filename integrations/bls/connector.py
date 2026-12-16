"""BLS Public Data API v2 - https://www.bls.gov/developers/
Free key: 500 queries/day, 50 series/query, 20 years/query, 50 requests/10 s.
The key must be renewed at least once a year."""

import httpx

from integrations.common.env import env
from integrations.common.ratelimit import RateLimiter
from integrations.common.result import CheckResult

BASE = "https://api.bls.gov/publicAPI/v2/timeseries/data/"
STARTER_SERIES = {
    "cpi_u": "CUUR0000SA0",
    "unemployment_rate": "LNS14000000",
    "nonfarm_payrolls": "CES0000000001",
}
_LIMITER = RateLimiter(40, 10)


def fetch(series_ids: list[str], start_year: int, end_year: int) -> httpx.Response:
    if len(series_ids) > 50 or end_year - start_year > 19:
        raise ValueError("BLS v2 limits: <=50 series and <=20 years per query")
    _LIMITER.wait()
    body = {
        "seriesid": series_ids,
        "startyear": str(start_year),
        "endyear": str(end_year),
        "registrationkey": env("BLS_API_KEY"),
    }
    return httpx.post(BASE, json=body, timeout=30)


def check() -> CheckResult:
    if not env("BLS_API_KEY"):
        return CheckResult("BLS", "waiting_for_credentials", "Set BLS_API_KEY in .env")
    try:
        r = fetch(["LNS14000000"], 2024, 2024)
    except httpx.HTTPError as e:
        return CheckResult("BLS", "failed", type(e).__name__)
    ok = r.status_code == 200 and r.json().get("status") == "REQUEST_SUCCEEDED"
    return CheckResult("BLS", "ok" if ok else "failed", "key valid" if ok else f"HTTP {r.status_code}")
