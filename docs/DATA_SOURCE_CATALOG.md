# Data Source Catalog

Each dataset Anchorline will need, where it can come from for free, and what is **missing**. Nothing here invents data. Gaps are listed as gaps.

## Corporate events & reference data
| Dataset | Free source(s) | Status | Gaps / notes |
|---|---|---|---|
| Earnings announcements (actual releases) | SEC 8-K Item 2.02 (+ exhibit 99.1) | PREPARED | Official, point-in-time accurate via acceptance time |
| Earnings **calendar** (future dates) | Finnhub `/calendar/earnings` (prototype), Alpha Vantage `EARNINGS_CALENDAR` (25/day) | RESTRICTED | **No free, commercially licensed earnings calendar found.** Nasdaq/NYSE calendar pages have not been terms-reviewed, so not scraped |
| Dividends, splits, corporate actions | Alpaca `/v1/corporate-actions` (free plan lists corporate actions) | WAITING FOR ACCOUNT | Historical depth UNVERIFIED |
| Insider transactions | SEC Form 4 (+ /A) | PREPARED | Parsing XML ownership docs is Phase 2 work |
| Institutional ownership | SEC 13F-HR; 13D/13G (activist/5% holders) | PREPARED | 13F is quarterly with up to 45-day lag; model the lag |
| Short interest | FINRA consolidated short interest (Public credential) | WAITING FOR ACCOUNT | Twice monthly; settlement vs publication dates differ |
| Daily short-sale volume | FINRA Reg SHO daily files | WAITING FOR ACCOUNT | Off-exchange only; **not** short interest |
| Ticker changes | SEC submissions `formerNames` (company names); Alpaca assets | PREPARED | **No free, complete, dated ticker-change history found** |
| Delisted securities | SEC filings remain for delisted filers | PREPARED | **No free survivorship-free security master.** Current-only lists (SEC ticker map, Nasdaq symbol directory) are biased |
| Trading halts | Nasdaq Trader halt RSS (≤ once a minute) | PREPARED | Terms UNVERIFIED for commercial use |
| Exchange holidays / market calendar | `exchange_calendars` (XNYS) + Alpaca `/v2/calendar` | PREPARED | Unscheduled closures need manual addition |
| Company identifiers | SEC CIK ↔ ticker (`company_tickers.json`) | PREPARED | FIGI/CUSIP: OpenFIGI free tier exists, terms UNVERIFIED; CUSIP is licensed (UNAVAILABLE free) |
| Industry / sector classification | SEC SIC codes (in submissions JSON) | PREPARED | **GICS is proprietary (UNAVAILABLE free)** |

## Exchanges / regulators evaluated
| Source | Useful free data | Decision |
|---|---|---|
| Nasdaq Trader | Symbol directory files, halt RSS | Use (pending terms review) |
| NYSE | Public holiday/notice pages | Not used. Calendar comes from the library. No NYSE API reviewed |
| SEC | Filings, XBRL, insiders, ownership | Core source |
| FINRA | Short interest, short volume | Use Public credential only |
| CFTC | COT positioning | Use (macro/futures context) |
| Alpaca | Bars, quotes, trades, corporate actions, calendar | Core (paper) |
| Company IR / press-release sites | Announcements | Per-site approval in `configs/scraper_allowlist.yaml` |

## Market data
| Dataset | Source | Notes |
|---|---|---|
| Daily/intraday bars, quotes, trades | Alpaca (IEX feed) | Partial-market volume; since 2016 |
| Real-time stream | Alpaca IEX WebSocket | 30 symbols max on free |
| Consolidated (SIP) data | — | **UNAVAILABLE free** |
