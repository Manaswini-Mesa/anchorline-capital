"""SEC EDGAR - https://www.sec.gov/edgar/sec-api-documentation
Free, no key. SEC requires a descriptive User-Agent (name + email) and allows at
most 10 requests/second in total across all machines. We cap at 8/s."""

from __future__ import annotations

from integrations.common.env import env
from integrations.common.http import ApiClient
from integrations.common.ratelimit import RateLimiter
from integrations.common.result import CheckResult

DATA_BASE = "https://data.sec.gov"
WWW_BASE = "https://www.sec.gov"
_LIMITER = RateLimiter(8, 1)  # shared across both hosts: SEC counts total requests

ENDPOINTS = {
    "submissions": "/submissions/CIK{cik10}.json",
    "company_facts": "/api/xbrl/companyfacts/CIK{cik10}.json",
    "company_concept": "/api/xbrl/companyconcept/CIK{cik10}/{taxonomy}/{tag}.json",
    "frames": "/api/xbrl/frames/{taxonomy}/{tag}/{unit}/{period}.json",
    # www.sec.gov
    "ticker_map": "/files/company_tickers.json",
    "ticker_map_exchange": "/files/company_tickers_exchange.json",
    "filing_index": "/Archives/edgar/data/{cik}/{accession_nodash}/",
    "full_index": "/Archives/edgar/full-index/{year}/QTR{quarter}/master.idx",
    "daily_index": "/Archives/edgar/daily-index/{year}/QTR{quarter}/",
    "bulk_submissions": "/Archives/edgar/daily-index/bulkdata/submissions.zip",
    "bulk_companyfacts": "/Archives/edgar/daily-index/xbrl/companyfacts.zip",
    "current_feed_atom": "/cgi-bin/browse-edgar?action=getcurrent&type={form}&output=atom",
}
FORMS_OF_INTEREST = ["10-K", "10-Q", "8-K", "20-F", "4", "SC 13D", "SC 13G", "13F-HR"]
CONFIG = {
    "name": "sec_edgar",
    "base_url": DATA_BASE,
    "env_vars": ["SEC_EDGAR_USER_AGENT"],
    "rate_limit": {"calls": 10, "period_s": 1},
    "use_limiter": {"calls": 8, "period_s": 1},
}


def cik10(cik: int | str) -> str:
    return str(int(cik)).zfill(10)


def _headers() -> dict[str, str]:
    return {"User-Agent": env("SEC_EDGAR_USER_AGENT") or "", "Accept-Encoding": "gzip, deflate"}


def client(www: bool = False) -> ApiClient:
    return ApiClient("sec_edgar", WWW_BASE if www else DATA_BASE, _LIMITER, headers=_headers())


def _json(path: str, www: bool = False) -> dict:
    with client(www) as c:
        r = c.get(path)
    r.raise_for_status()
    return r.json()


def submissions(cik: int | str) -> dict:
    return _json(ENDPOINTS["submissions"].format(cik10=cik10(cik)))


def company_facts(cik: int | str) -> dict:
    return _json(ENDPOINTS["company_facts"].format(cik10=cik10(cik)))


def company_concept(cik: int | str, taxonomy: str, tag: str) -> dict:
    return _json(ENDPOINTS["company_concept"].format(cik10=cik10(cik), taxonomy=taxonomy, tag=tag))


def frames(taxonomy: str, tag: str, unit: str, period: str) -> dict:
    return _json(ENDPOINTS["frames"].format(taxonomy=taxonomy, tag=tag, unit=unit, period=period))


def ticker_map() -> dict:
    return _json(ENDPOINTS["ticker_map"], www=True)


def check() -> CheckResult:
    ua = env("SEC_EDGAR_USER_AGENT")
    if not ua or "example.com" in ua:
        return CheckResult(
            "SEC EDGAR",
            "waiting_for_credentials",
            "Set SEC_EDGAR_USER_AGENT to 'Your Name your-real-email' in .env",
        )
    with client() as c:
        r = c.get(ENDPOINTS["submissions"].format(cik10=cik10(320193)))
    if r.status_code == 200:
        return CheckResult("SEC EDGAR", "ok", f"reachable (sample entity: {r.json().get('name')})")
    return CheckResult("SEC EDGAR", "failed", f"HTTP {r.status_code}")
