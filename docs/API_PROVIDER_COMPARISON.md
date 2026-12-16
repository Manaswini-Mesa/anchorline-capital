# API Provider Comparison

_Verified 2026-12-16 against official pages (sources in `FREE_TIER_AND_LICENSING_REGISTER.md`). UNVERIFIED = not confirmed._

## Market data & paper trading
| | Alpaca (Basic, free) | Finnhub (free) | Alpha Vantage (free) |
|---|---|---|---|
| Card needed | No (paper) | No | No |
| Limits | 200 calls/min; WebSocket 30 symbols | 60 calls/min | 25 requests/day |
| Real-time | IEX only (one exchange) | US quotes | Premium only |
| History | Since 2016; latest 15 min of SIP blocked | Candles are premium | Compact (100 points) |
| Commercial use | UNVERIFIED (exchange data rules) | **No** (personal use) | **No** (non-commercial) |
| Role in Anchorline | **Primary** bars + paper broker | Prototype only | Backup only |

**IEX vs SIP:** IEX is one exchange, so its volume and prints are a small slice of the market. SIP is the consolidated tape of all exchanges and needs a $99/month plan, which is **not used**. Backtests on IEX volume understate real liquidity, and IEX prices can differ slightly from SIP.

## News
| | GDELT | Marketaux | NewsAPI.org | NewsCatcher | Finnhub news | RSS / IR / SEC 8-K |
|---|---|---|---|---|---|---|
| Key | No | Yes | Yes | Yes | Yes | No |
| Free limit | Unpublished (be polite) | 100 req/day, 3 articles each | 100 req/day, 24 h delay, 1-month search | **Trial only** (10k calls) | 60/min | Per source |
| Commercial | **Yes** (cite + link) | UNVERIFIED | **No — dev/test only** | Paid | **No** | Per source; SEC public |
| Full text | No (URLs + metadata) | Snippets | No | Paid | Headlines/summary | Per terms |
| Status | PREPARED | RESTRICTED | RESTRICTED | UNAVAILABLE | RESTRICTED | PREPARED |

**Not depending on one provider:** GDELT for broad coverage, SEC 8-K for official company events, RSS/IR feeds once approved, and Marketaux for prototyping. Every news item keeps its source, so providers can be swapped.

## Macro
| | FRED/ALFRED | BLS | BEA | Census | Treasury | Fed DDP | CFTC |
|---|---|---|---|---|---|---|---|
| Key | Yes | Yes (v2) | Yes | Yes | No | No | No (token optional) |
| Limit | 120/min | 500/day, 50 series, 20 yrs | 100 req/min | 50 vars/query | 429 when throttled | n/a (files) | Socrata throttles |
| Vintages (point-in-time) | **Yes** (ALFRED) | No | No | No | No | No | Release dates |
| Commercial | **Restricted** (non-commercial terms, 3rd-party series) | Public domain | Public (attribution) | Public | Public (UNVERIFIED wording) | Public (UNVERIFIED) | Public |

**Recommendation:** pull from primary government sources (BLS/BEA/Treasury) for anything commercial. Use ALFRED for point-in-time research.

## Filings & positioning
| | SEC EDGAR | FINRA (Public credential) | CFTC COT |
|---|---|---|---|
| Key | No (User-Agent) | OAuth client credentials | No |
| Limit | 10 req/s total | 10 GB/month | Socrata limits |
| Data | Filings, XBRL, insiders (Form 4), 13D/G, 13F | Short interest, daily short-sale volume | Futures positioning |
| PIT anchor | `acceptanceDateTime` | Publication date | Friday release (Tuesday positions) |
