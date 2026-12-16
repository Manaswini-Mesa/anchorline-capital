"""FINRA Query API - https://developer.finra.org/docs
Use ONLY the free Public credential type ($0). Public credentials are capped at
10 GB/month (deactivated until next month if exceeded). OAuth2 client credentials."""

import httpx

from integrations.common.env import env
from integrations.common.result import CheckResult

TOKEN_URL = "https://ews.fip.finra.org/fip/rest/ews/oauth2/access_token?grant_type=client_credentials"  # noqa: S105 - public OAuth endpoint, not a secret
API_BASE = "https://api.finra.org"
DATASETS = {
    "consolidated_short_interest": "/data/group/otcMarket/name/consolidatedShortInterest",
    "reg_sho_daily_short_volume": "/data/group/otcMarket/name/regShoDaily",
}


def token() -> str:
    r = httpx.post(
        TOKEN_URL, auth=(env("FINRA_CLIENT_ID") or "", env("FINRA_CLIENT_SECRET") or ""), timeout=20
    )
    r.raise_for_status()
    return r.json()["access_token"]


def query(dataset: str, limit: int = 10, filters: list[dict] | None = None) -> httpx.Response:
    body = {"limit": limit, **({"compareFilters": filters} if filters else {})}
    headers = {"Authorization": f"Bearer {token()}", "Accept": "application/json"}
    return httpx.post(API_BASE + DATASETS[dataset], json=body, timeout=30, headers=headers)


def check() -> CheckResult:
    if not (env("FINRA_CLIENT_ID") and env("FINRA_CLIENT_SECRET")):
        return CheckResult(
            "FINRA",
            "waiting_for_credentials",
            "Create a PUBLIC credential in the FINRA API Console; set ID/SECRET",
        )
    try:
        r = query("consolidated_short_interest", limit=1)
    except httpx.HTTPError as e:
        return CheckResult("FINRA", "failed", type(e).__name__)
    return CheckResult("FINRA", "ok" if r.status_code == 200 else "failed", f"HTTP {r.status_code}")
