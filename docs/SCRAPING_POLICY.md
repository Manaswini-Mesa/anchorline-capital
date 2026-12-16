# Scraping Policy

**Phase 1 scrapes nothing.** The framework exists and is tested against synthetic fixtures only.

## Order of preference
1. Official API → 2. Official bulk download/feed → 3. Scraping, **only** when the site's terms allow it.

## Hard rules (enforced in code where possible)
| Rule | Enforcement |
|---|---|
| Only approved domains | `configs/scraper_allowlist.yaml`. Fetcher raises `PolicyViolation` unless `status: approved` **and** `terms_reviewed: true`. Phase 1 approves nothing |
| Website terms checked | A human reads the ToS and records `terms_url` + `commercial_reuse` before approval |
| robots.txt | Fetched and obeyed for every URL. Unreadable robots counts as disallow |
| Rate limits | Per-domain minimum interval (default 2 s; SEC 0.125 s; Nasdaq 60 s) |
| Timeouts / retries / backoff | 20 s timeout; Tenacity exponential backoff, 3 attempts on 429/5xx only |
| HTTP caching / conditional requests | ETag/Last-Modified stored; `If-None-Match`/`If-Modified-Since` sent; 304 served from cache |
| **Never bypass** paywalls, logins, CAPTCHAs, subscriptions, auth or access controls | 401/402/403/407/451 and CAPTCHA/paywall/login markers stop the fetch. No cookies or credentials are sent. No retry around blocks |
| Copyright | Store metadata + link by default (`store_full_text: false`). Full text only where terms allow |
| Public ≠ reusable | Commercial reuse recorded per source. UNVERIFIED blocks production use |
| Identification | Descriptive User-Agent with a contact email |

## Extraction & quality
Canonical URL, title, author and publication time come from JSON-LD, then meta tags, then trafilatura, then dateparser (UTC). Tickers are found by exchange-prefix and `$TICKER` patterns, filtered against the SEC ticker list. Duplicates are caught by normalised URL (tracking parameters stripped) and content SHA-256. Quality flags: missing title, missing date, missing canonical URL, short text. Source health is written to `data/reports/source_health.json` and a domain is flagged after 3 consecutive failures. Parser tests are in `tests/test_scraping.py`.

## Approving a new source (checklist)
- [ ] Read the Terms of Use: automated access allowed? Commercial reuse? Storage?
- [ ] Read robots.txt for the paths you need
- [ ] Prefer an RSS/API endpoint if one exists
- [ ] Add an entry to `configs/scraper_allowlist.yaml` with `terms_url`, `commercial_reuse`, interval
- [ ] Add a parser fixture and test
- [ ] Record the decision in the table below

| Domain | Purpose | Terms reviewed (date, who) | Commercial reuse | Decision |
|---|---|---|---|---|
| www.sec.gov | EDGAR Atom feed | pending | Public filings — permitted | pending_review |
| www.nasdaqtrader.com | Halts RSS, symbol files | pending | UNVERIFIED | pending_review |
