# Integration Registry

_Generated from `configs/integration_registry.yaml` - last verified 2026-12-16. Do not edit by hand; run `python scripts/build_registry.py`._

> Connection tests could not run from the build sandbox (provider hosts are blocked there). Every connection test is NOT TESTED until run on your PC with `python scripts/check_connections.py`.

| ID | Provider | Category | Status | Connection test | Auth | Env vars | Rate limits |
|---|---|---|---|---|---|---|---|
| sec_edgar | U.S. Securities and Exchange Commission | filings | PREPARED | NOT TESTED (sandbox blocked) - needs SEC_EDGAR_USER_AGENT with your real email | User-Agent header with name + contact email | SEC_EDGAR_USER_AGENT | Max 10 requests/second total across all machines (we use 8/s) |
| alpaca | Alpaca Markets | broker_paper_trading_and_market_data | READY | PASSED 2026-12-16 on Windows dev PC - paper account ACTIVE; IEX daily bars returned (read-only, no orders) | API key ID + secret (PAPER keys only) | ALPACA_API_KEY_ID; ALPACA_API_SECRET_KEY; ALPACA_PAPER; ALPACA_BASE_URL; ALPACA_DATA_FEED | 200 historical API calls/min; WebSocket 30 symbols |
| fred | Federal Reserve Bank of St. Louis (FRED + ALFRED) | macroeconomic | RESTRICTED | NOT TESTED - needs FRED_API_KEY | api_key query parameter (32-char) | FRED_API_KEY | 120 requests/minute per key (we use 100) |
| treasury_fiscal_data | U.S. Department of the Treasury - Fiscal Data | macroeconomic | READY | PASSED 2026-12-16 on Windows dev PC (check_connections + pytest -m live; no key) | none |  | No fixed published limit; HTTP 429 when throttled (back off) |
| bea | U.S. Bureau of Economic Analysis | macroeconomic | READY | PASSED 2026-12-16 on Windows dev PC - key valid, reachable | UserID query parameter | BEA_API_KEY | 100 requests/min, 100 MB/min, 30 errors/min |
| bls | U.S. Bureau of Labor Statistics | macroeconomic | READY | PASSED 2026-12-16 on Windows dev PC - key valid | registrationkey in POST body (v2) | BLS_API_KEY | v2: 500 queries/day, 50 series/query, 20 years/query, 50 requests/10 s (v1 no key: 25/day) |
| census | U.S. Census Bureau | macroeconomic | WAITING FOR ACCOUNT | NOT TESTED - needs CENSUS_API_KEY | key query parameter | CENSUS_API_KEY | 50 variables/query; Census guidance conflicts: one page says 500 queries/IP/day without a key, the current Query Limits page says a key is required for all queries - get a key |
| federal_reserve_board | Board of Governors of the Federal Reserve System | macroeconomic | PREPARED | NOT TESTED | none |  | UNVERIFIED (no published limit) |
| cftc_cot | Commodity Futures Trading Commission | positioning | READY | PASSED 2026-12-16 on Windows dev PC (check_connections + pytest -m live; dataset id 6dca-aqww OK) | none (optional X-App-Token) | CFTC_APP_TOKEN | Socrata throttles anonymous requests; app token raises limits (exact numbers UNVERIFIED) |
| finra | FINRA | short_interest_and_otc | WAITING FOR ACCOUNT | NOT TESTED | OAuth2 client credentials (Public credential) | FINRA_CLIENT_ID; FINRA_CLIENT_SECRET | Public/Test credentials limited to 10 GB data per month (credential deactivated until next month if exceeded) |
| gdelt | The GDELT Project | news | RESTRICTED | DOC API FAILED 2026-12-16 on Windows dev PC: HTTP 429 even after 45 s back-off (throttles this network). Raw 15-min files (data.gdeltproject.org/gdeltv2/lastupdate.txt, connector gdelt_files) PASSED - use those | none | GDELT_MIN_INTERVAL_SECONDS | Unpublished; be polite (~1 request / 5 s used) |
| finnhub | Finnhub | news_and_market_data | RESTRICTED | NOT TESTED - needs key | X-Finnhub-Token header | FINNHUB_API_KEY | 60 API calls/minute (free) |
| alpha_vantage | Alpha Vantage | news_and_market_data | RESTRICTED | NOT TESTED - needs key | apikey query parameter | ALPHA_VANTAGE_API_KEY | 25 requests/day (and ~5/min) |
| marketaux | Marketaux | news | RESTRICTED | NOT TESTED - needs key | api_token query parameter | MARKETAUX_API_KEY | 100 requests/day, 3 articles per news request |
| newsapi | NewsAPI.org | news | RESTRICTED | NOT TESTED - needs key | X-Api-Key header | NEWSAPI_API_KEY | 100 requests/day; articles delayed 24 h; search up to 1 month old; CORS localhost only |
| newscatcher | NewsCatcher | news | UNAVAILABLE | NOT TESTED - not set up (trial-only violates the no-paid-trials rule) | x-api-token header | NEWSCATCHER_API_KEY | Trial: 1 call/second |
| rss_and_ir_feeds | Public RSS/Atom feeds, company investor-relations pages and press-release feeds | news | PREPARED | NOT TESTED - no sources approved yet | none |  | Per-domain politeness limit (default 1 req / 2 s) enforced by the scraper framework |
| nasdaq_trader | Nasdaq Trader (symbol directory + trade halt RSS) | reference_data | READY | PASSED 2026-12-16 on Windows dev PC (symbol directory reachable) | none |  | Halt RSS: do not query more than once a minute |
| exchange_calendar | exchange_calendars (open-source library) + Alpaca /v2/calendar | reference_data | PREPARED | N/A (library) - unit-tested in sandbox | none |  | N/A (offline) |
| supabase | Supabase | database_auth_storage | WAITING FOR ACCOUNT | NOT TESTED - needs credentials | Project URL + anon key (client) / service-role key (server) / Postgres URL | SUPABASE_URL; SUPABASE_ANON_KEY; SUPABASE_SERVICE_ROLE_KEY; DATABASE_URL | 500 MB database per project, 1 GB file storage, 5 GB egress, 50,000 MAU |
| gmail_api | Google (Gmail API + OAuth 2.0) | email | WAITING FOR ACCOUNT | NOT TESTED - template only; no scopes requested in Phase 1 | OAuth 2.0 (least privilege scope gmail.send) | GOOGLE_OAUTH_CLIENT_ID; GOOGLE_OAUTH_CLIENT_SECRET; GOOGLE_OAUTH_REDIRECT_URI; GMAIL_SCOPES | Per-user sending limits of the Gmail account (UNVERIFIED exact numbers) |
| resend | Resend | email | WAITING FOR ACCOUNT | NOT TESTED - template only | Bearer API key | RESEND_API_KEY; EMAIL_FROM | 100 emails/day, 3,000/month (sent + received count); domain limit per plan |
| mailersend | MailerSend | email | WAITING FOR ACCOUNT | NOT TESTED - template only | Bearer API token | MAILERSEND_API_KEY | 500/month, 100/day |
| telegram_bot | Telegram Bot API | notifications | WAITING FOR ACCOUNT | NOT TESTED - template only | bot token in URL path | TELEGRAM_BOT_TOKEN; TELEGRAM_CHAT_ID | ~1 msg/s per chat, 20 msgs/min per group, ~30 msgs/s bulk |
| discord | Discord (webhooks / bot API) | notifications | WAITING FOR ACCOUNT | NOT TESTED - template only | webhook URL (contains secret token) | DISCORD_WEBHOOK_URL | Global 50 requests/s per bot; webhooks have per-route limits (read headers) |
| supabase_auth | Supabase Auth | authentication | WAITING FOR ACCOUNT | NOT TESTED | anon key + RLS | SUPABASE_URL; SUPABASE_ANON_KEY | Supabase project limits |
| sentry | Sentry | monitoring | WAITING FOR ACCOUNT | NOT TESTED - SDK wired, disabled until SENTRY_DSN set | DSN | SENTRY_DSN | 5K errors/month on Developer |
| prometheus_grafana | Prometheus + Grafana (self-hosted OSS) / Grafana Cloud Free | monitoring | PREPARED | NOT TESTED - Docker Desktop not installed (skipped: only ~19 GB free on C:) | none locally |  | N/A |
| github | GitHub (repo, CLI, Actions) | dev_tooling | READY | PASSED 2026-12-16 on Windows dev PC - gh 2.101.0 logged in; local repo + first commit; NOT pushed (no remote yet) | gh auth login (browser OAuth) |  | 2,000 min/month private; Windows/macOS runners consume minutes faster |
| vercel | Vercel | deployment | RESTRICTED | NOT TESTED - nothing deployed (by design) | GitHub login |  | Hobby usage caps; exceeding can pause the team until 30 days pass |
| render | Render | deployment | RESTRICTED | NOT TESTED - nothing deployed | GitHub login |  | Free web service spins down after 15 min without traffic (~1 min cold start); free Postgres 1 GB and expires after 30 days; background workers and cron jobs have NO free plan |
| cloudflare_pages | Cloudflare Pages | deployment | WAITING FOR ACCOUNT | NOT TESTED - nothing deployed | GitHub login |  | Pages Functions share Workers Free 100,000 requests/day |
| ngrok | ngrok | dev_tooling | WAITING FOR ACCOUNT | NOT TESTED - only needed later for webhook testing | authtoken | NGROK_AUTHTOKEN | Monthly bandwidth/request quotas (see docs) |
| finbert | ProsusAI/finbert (Hugging Face) | ai_model | PREPARED | NOT TESTED - download is manual (python -m models.download finbert) | none | FINBERT_MODEL_ID; HF_HOME | N/A locally |
| ollama | Ollama | ai_runtime | READY | PASSED 2026-12-16 on Windows dev PC - Ollama 0.40.22 installed (hash + signature verified), API reachable; no model pulled yet | none (localhost) | OLLAMA_HOST; OLLAMA_MODEL | Hardware-bound |
| mcp_fred | Federal Reserve Bank of St. Louis - FRED MCP Connector | mcp_dev_tool | PREPARED | NOT TESTED - add only if you want FRED inside Claude chats | Sign-in authorisation (Okta) - no FRED API key |  | UNVERIFIED |
| mcp_supabase | Supabase (official MCP server) | mcp_dev_tool | PREPARED | NOT TESTED - needs Supabase project | Browser OAuth (default) or PAT for CI |  | N/A |
| mcp_github | GitHub (official github-mcp-server) | mcp_dev_tool | RESTRICTED | NOT TESTED | PAT (local Docker) or OAuth/PAT (remote) | GITHUB_PAT | GitHub API limits |

## Details

### sec_edgar - U.S. Securities and Exchange Commission
- **Status:** PREPARED
- **Docs:** https://www.sec.gov/edgar/sec-api-documentation  |  **Register:** none (no account; declare User-Agent)
- **Base URL:** `https://data.sec.gov`
- **Endpoints:**
  - `/submissions/CIK##########.json (filing history, tickers, former names, SIC)`
  - `/api/xbrl/companyfacts/CIK##########.json`
  - `/api/xbrl/companyconcept/CIK##########/{taxonomy}/{tag}.json`
  - `/api/xbrl/frames/{taxonomy}/{tag}/{unit}/{period}.json`
  - `https://www.sec.gov/files/company_tickers.json (ticker<->CIK)`
  - `https://www.sec.gov/Archives/edgar/data/{cik}/{accession}/ (filing archives)`
  - `https://www.sec.gov/Archives/edgar/full-index/{year}/QTR{n}/ (historical indexes)`
  - `https://www.sec.gov/Archives/edgar/daily-index/bulkdata/submissions.zip`
  - `https://www.sec.gov/Archives/edgar/daily-index/xbrl/companyfacts.zip`
  - `https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&output=atom (RSS/Atom)`
- **Historical coverage:** EDGAR electronic filings from 1994/1995; XBRL financial data from ~2009
- **Point-in-time:** Yes - acceptanceDateTime = first public availability; XBRL facts carry 'filed' date  |  **Survivorship-bias-free:** Filings: yes (all filers retained). Ticker map: no (current only)
- **Alternative:** edgartools (open-source wrapper of the same data)
- **Known limitations:**
  - No API key, but non-compliant bots get IP-throttled
  - Pre-1994 filings are paper only
  - company_tickers.json lists CURRENT tickers only (survivorship-biased)

### alpaca - Alpaca Markets
- **Status:** READY
- **Docs:** https://docs.alpaca.markets/  |  **Register:** https://app.alpaca.markets/signup
- **Base URL:** `https://paper-api.alpaca.markets (trading) | https://data.alpaca.markets (data)`
- **Endpoints:**
  - `GET /v2/account, /v2/positions, /v2/orders, /v2/orders/{id}, /v2/clock, /v2/calendar (read-only in Phase 1)`
  - `GET /v2/stocks/bars, /v2/stocks/quotes, /v2/stocks/trades (feed=iex)`
  - `GET /v1/corporate-actions`
  - `wss://stream.data.alpaca.markets/v2/iex (real-time, max 30 symbols on free)`
- **Historical coverage:** Since 2016 (7+ years); free plan cannot query the latest 15 minutes of SIP data
- **Point-in-time:** Bars are as-traded; corporate-action adjustment controlled by 'adjustment' param  |  **Survivorship-bias-free:** UNVERIFIED (coverage of delisted symbols not confirmed)
- **Alternative:** Yahoo/stooq-type sources are NOT recommended (terms); Tiingo/Polygon free tiers - evaluate separately
- **Known limitations:**
  - Free real-time = IEX exchange only (~a few % of volume), not the consolidated SIP tape
  - IEX volumes/prices differ from SIP; backtests on IEX volume understate real volume
  - SIP (all exchanges) requires Algo Trader Plus ($99/mo) - NOT used
  - Code blocks live endpoints and exposes no order-submission functions

### fred - Federal Reserve Bank of St. Louis (FRED + ALFRED)
- **Status:** RESTRICTED
- **Docs:** https://fred.stlouisfed.org/docs/api/fred/  |  **Register:** https://fredaccount.stlouisfed.org/apikeys
- **Base URL:** `https://api.stlouisfed.org/fred`
- **Endpoints:**
  - `/series, /series/observations (rates, CPI, payrolls, unemployment, GDP, Treasury yields)`
  - `/series/vintagedates and observations with realtime_start/realtime_end (ALFRED vintages)`
  - `/release/dates, /releases/dates (data release dates)`
- **Historical coverage:** Series-dependent, often decades; ALFRED vintages for revision history
- **Point-in-time:** Yes via ALFRED realtime periods  |  **Survivorship-bias-free:** N/A (macro series)
- **Alternative:** Primary sources directly: BLS, BEA, Treasury, Fed DDP (public domain)
- **Known limitations:**
  - Default FRED returns latest revised values - NOT point-in-time; use ALFRED vintages for backtests
  - Commercial use of Anchorline outputs needs licensing review

### treasury_fiscal_data - U.S. Department of the Treasury - Fiscal Data
- **Status:** READY
- **Docs:** https://fiscaldata.treasury.gov/api-documentation/  |  **Register:** none
- **Base URL:** `https://api.fiscaldata.treasury.gov/services/api/fiscal_service`
- **Endpoints:**
  - `/v2/accounting/od/debt_to_penny`
  - `/v2/accounting/od/avg_interest_rates`
  - `/v1/accounting/od/auctions_query`
  - `/v1/accounting/od/rates_of_exchange`
  - `/v1/accounting/dts/* (Daily Treasury Statement)`
- **Historical coverage:** Dataset-dependent (many from 2000s or earlier)
- **Point-in-time:** record_date per row; revisions possible  |  **Survivorship-bias-free:** N/A
- **Alternative:** FRED mirrors many Treasury series
- **Known limitations:**
  - Daily Treasury par yield curve lives on home.treasury.gov, not this API

### bea - U.S. Bureau of Economic Analysis
- **Status:** READY
- **Docs:** https://apps.bea.gov/api/signup/  |  **Register:** https://apps.bea.gov/api/signup/
- **Base URL:** `https://apps.bea.gov/api/data`
- **Endpoints:**
  - `method=GetData&datasetname=NIPA (GDP, PCE)`
  - `method=GetParameterValues`
  - `method=GETDATASETLIST`
- **Historical coverage:** NIPA tables back to 1929 (annual)
- **Point-in-time:** No (latest revision)  |  **Survivorship-bias-free:** N/A
- **Alternative:** FRED (GDP etc.) - with FRED's terms
- **Known limitations:**
  - Values are latest vintage; no built-in vintage history (use ALFRED)

### bls - U.S. Bureau of Labor Statistics
- **Status:** READY
- **Docs:** https://www.bls.gov/developers/  |  **Register:** https://data.bls.gov/registrationEngine/
- **Base URL:** `https://api.bls.gov/publicAPI/v2`
- **Endpoints:**
  - `POST /timeseries/data/ (CPI CUUR0000SA0, unemployment LNS14000000, payrolls CES0000000001)`
- **Historical coverage:** Series-dependent; 20 years per query
- **Point-in-time:** No (latest revision)  |  **Survivorship-bias-free:** N/A
- **Alternative:** v1 (no key, 25 queries/day)
- **Known limitations:**
  - No series catalogue via API; you must know series IDs
  - Annual key renewal

### census - U.S. Census Bureau
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://www.census.gov/data/developers.html  |  **Register:** https://api.census.gov/data/key_signup.html
- **Base URL:** `https://api.census.gov/data`
- **Endpoints:**
  - `/timeseries/eits/* (economic indicators: retail sales, housing starts)`
  - `/{year}/acs/*`
- **Historical coverage:** Dataset-dependent
- **Point-in-time:** No  |  **Survivorship-bias-free:** N/A
- **Alternative:** FRED mirrors key Census indicators
- **Known limitations:**
  - Key requirement wording is inconsistent across Census pages (UNVERIFIED which applies)

### federal_reserve_board - Board of Governors of the Federal Reserve System
- **Status:** PREPARED
- **Docs:** https://www.federalreserve.gov/datadownload/help/  |  **Register:** none
- **Base URL:** `https://www.federalreserve.gov/datadownload/`
- **Endpoints:**
  - `Release packages (e.g. H.15 selected interest rates) as SDMX/XML ZIP`
  - `Programmatic access recommended via FRED (DDP series mapped to FRED IDs)`
- **Historical coverage:** Release-dependent (H.15 decades)
- **Point-in-time:** No  |  **Survivorship-bias-free:** N/A
- **Alternative:** FRED API (Fed's own guide points there)
- **Known limitations:**
  - No REST API of its own; the Fed's July 2026 DDP notice points users to FRED or release XML files

### cftc_cot - Commodity Futures Trading Commission
- **Status:** READY
- **Docs:** https://dev.socrata.com/foundry/publicreporting.cftc.gov  |  **Register:** none (optional Socrata app token)
- **Base URL:** `https://publicreporting.cftc.gov/resource`
- **Endpoints:**
  - `/{dataset_id}.json with SoQL ($where, $limit, $offset) - Legacy, Disaggregated, TFF datasets`
- **Historical coverage:** Futures-only COT from 1986; options-and-futures from 1995
- **Point-in-time:** Use release date (Friday), not as-of date (Tuesday)  |  **Survivorship-bias-free:** N/A
- **Alternative:** Historical compressed files on cftc.gov
- **Known limitations:**
  - Weekly (Tuesday positions released Friday 3:30 pm ET) - publication lag must be modelled

### finra - FINRA
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://developer.finra.org/docs  |  **Register:** https://developer.finra.org (API Console via FINRA Gateway, Individual user)
- **Base URL:** `https://api.finra.org`
- **Endpoints:**
  - `/data/group/otcMarket/name/consolidatedShortInterest`
  - `/data/group/otcMarket/name/regShoDaily (daily short-sale volume)`
- **Historical coverage:** Consolidated short interest: ~5 years; short-sale volume files beyond 365 days via download/API
- **Point-in-time:** Short interest has settlement date and later publication date - use publication date  |  **Survivorship-bias-free:** UNVERIFIED
- **Alternative:** FINRA downloadable daily short-sale volume files
- **Known limitations:**
  - Short-sale VOLUME is not short INTEREST
  - Some datasets restricted to member firms

### gdelt - The GDELT Project
- **Status:** RESTRICTED
- **Docs:** https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/  |  **Register:** none
- **Base URL:** `https://api.gdeltproject.org/api/v2`
- **Endpoints:**
  - `/doc/doc?query=...&mode=artlist&format=json`
  - `Raw 15-minute event/GKG files (data.gdeltproject.org)`
- **Historical coverage:** Events back to 1979; DOC API rolling window (UNVERIFIED length)
- **Point-in-time:** DATEADDED / seendate = first seen by GDELT  |  **Survivorship-bias-free:** N/A
- **Alternative:** Public RSS feeds
- **Known limitations:**
  - Machine-coded; noisy and duplicative
  - Article bodies are NOT included - only URLs/metadata

### finnhub - Finnhub
- **Status:** RESTRICTED
- **Docs:** https://finnhub.io/docs/api  |  **Register:** https://finnhub.io/register
- **Base URL:** `https://finnhub.io/api/v1`
- **Endpoints:**
  - `/quote`
  - `/company-news`
  - `/news`
  - `/calendar/earnings`
  - `/stock/profile2`
- **Historical coverage:** Limited on free; stock candles are premium (403 on free)
- **Point-in-time:** News 'datetime' = publish time  |  **Survivorship-bias-free:** UNVERIFIED
- **Alternative:** SEC EDGAR 8-K for company events; GDELT/RSS for news
- **Known limitations:**
  - PROTOTYPE ONLY
  - Never a sole dependency

### alpha_vantage - Alpha Vantage
- **Status:** RESTRICTED
- **Docs:** https://www.alphavantage.co/documentation/  |  **Register:** https://www.alphavantage.co/support/#api-key
- **Base URL:** `https://www.alphavantage.co/query`
- **Endpoints:**
  - `function=NEWS_SENTIMENT`
  - `function=EARNINGS_CALENDAR`
  - `function=TIME_SERIES_DAILY (compact)`
- **Historical coverage:** Free outputs limited (compact = 100 points; some functions premium-only)
- **Point-in-time:** time_published on news items  |  **Survivorship-bias-free:** UNVERIFIED
- **Alternative:** SEC + GDELT
- **Known limitations:**
  - 25/day is too small for scheduled use - cache aggressively

### marketaux - Marketaux
- **Status:** RESTRICTED
- **Docs:** https://www.marketaux.com/documentation  |  **Register:** https://www.marketaux.com/register
- **Base URL:** `https://api.marketaux.com/v1`
- **Endpoints:**
  - `/news/all?symbols=...&filter_entities=true`
- **Historical coverage:** UNVERIFIED for free plan
- **Point-in-time:** published_at  |  **Survivorship-bias-free:** N/A
- **Alternative:** GDELT
- **Known limitations:**
  - 3 articles/request = ~300 articles/day max

### newsapi - NewsAPI.org
- **Status:** RESTRICTED
- **Docs:** https://newsapi.org/docs  |  **Register:** https://newsapi.org/register
- **Base URL:** `https://newsapi.org/v2`
- **Endpoints:**
  - `/everything`
  - `/top-headlines`
- **Historical coverage:** 1 month on free
- **Point-in-time:** publishedAt (but 24 h delayed delivery on free)  |  **Survivorship-bias-free:** N/A
- **Alternative:** GDELT, RSS
- **Known limitations:**
  - DEV-ONLY: must never feed the running platform

### newscatcher - NewsCatcher
- **Status:** UNAVAILABLE
- **Docs:** https://www.newscatcherapi.com/docs  |  **Register:** https://www.newscatcherapi.com/
- **Base URL:** `https://v3-api.newscatcherapi.com/api`
- **Endpoints:**
  - `/search`
- **Historical coverage:** Trial: ~2 weeks
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** GDELT + RSS
- **Known limitations:**
  - Template kept for future evaluation only

### rss_and_ir_feeds - Public RSS/Atom feeds, company investor-relations pages and press-release feeds
- **Status:** PREPARED
- **Docs:** per source  |  **Register:** none
- **Base URL:** `per source (configs/scraper_allowlist.yaml)`
- **Endpoints:**
  - `Feed URLs listed per approved source`
  - `SEC Atom feed for new filings`
- **Historical coverage:** Feeds show recent items only; no archive guarantee
- **Point-in-time:** pubDate / first-seen timestamp recorded  |  **Survivorship-bias-free:** N/A
- **Alternative:** SEC 8-K (official corporate announcements)
- **Known limitations:**
  - Each domain needs terms + robots review before it enters the allowlist

### nasdaq_trader - Nasdaq Trader (symbol directory + trade halt RSS)
- **Status:** READY
- **Docs:** https://www.nasdaqtrader.com/trader.aspx?id=symboldirdefs  |  **Register:** none
- **Base URL:** `https://www.nasdaqtrader.com`
- **Endpoints:**
  - `/dynamic/SymDir/nasdaqlisted.txt`
  - `/dynamic/SymDir/otherlisted.txt`
  - `/rss.aspx?feed=tradehalts (current; &haltdate=mmddyyyy for history)`
- **Historical coverage:** Symbol directory = current only; halts by date query
- **Point-in-time:** File Creation Time row in each file  |  **Survivorship-bias-free:** No
- **Alternative:** SEC company_tickers.json; Alpaca /v2/assets
- **Known limitations:**
  - Current listings only - not survivorship-bias-free

### exchange_calendar - exchange_calendars (open-source library) + Alpaca /v2/calendar
- **Status:** PREPARED
- **Docs:** https://github.com/gerrymanoim/exchange_calendars  |  **Register:** none
- **Base URL:** `local library (XNYS calendar)`
- **Endpoints:**
  - `xcals.get_calendar('XNYS')`
- **Historical coverage:** Holidays/early closes for decades; future years projected
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** pandas_market_calendars; Alpaca calendar API
- **Known limitations:**
  - Unscheduled closures must be added when announced

### supabase - Supabase
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://supabase.com/docs  |  **Register:** https://supabase.com/dashboard/sign-up
- **Base URL:** `https://<project-ref>.supabase.co`
- **Endpoints:**
  - `Postgres (pooler)`
  - `/auth/v1`
  - `/storage/v1`
  - `/rest/v1`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Local PostgreSQL + pgvector via docker-compose (included)
- **Known limitations:**
  - No automatic backups on free
  - 500 MB fills quickly with tick/news data - keep bulk data in local Parquet

### gmail_api - Google (Gmail API + OAuth 2.0)
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://developers.google.com/gmail/api/quickstart/python  |  **Register:** https://console.cloud.google.com/
- **Base URL:** `https://gmail.googleapis.com`
- **Endpoints:**
  - `users.messages.send`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Resend
- **Known limitations:**
  - Restricted scopes need Google verification for public apps

### resend - Resend
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://resend.com/docs  |  **Register:** https://resend.com/signup
- **Base URL:** `https://api.resend.com`
- **Endpoints:**
  - `POST /emails`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** MailerSend, Gmail API
- **Known limitations:**
  - Sending to others needs a verified domain you own

### mailersend - MailerSend
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://developers.mailersend.com/  |  **Register:** https://www.mailersend.com/signup
- **Base URL:** `https://api.mailersend.com/v1`
- **Endpoints:**
  - `POST /email`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Resend
- **Known limitations:**
  - Sign-up page pushes a 14-day Professional trial - decline it

### telegram_bot - Telegram Bot API
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://core.telegram.org/bots/faq  |  **Register:** @BotFather in Telegram
- **Base URL:** `https://api.telegram.org/bot<token>`
- **Endpoints:**
  - `sendMessage`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Discord webhook
- **Known limitations:**
  - Token in URL - never log full URLs (handled by redaction)

### discord - Discord (webhooks / bot API)
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://discord.com/developers/docs/topics/rate-limits  |  **Register:** Server Settings > Integrations > Webhooks
- **Base URL:** `https://discord.com/api/webhooks`
- **Endpoints:**
  - `POST /{id}/{token}`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Telegram
- **Known limitations:**
  - Webhook URL is a secret - store in .env

### supabase_auth - Supabase Auth
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://supabase.com/docs/guides/auth  |  **Register:** https://supabase.com/dashboard/sign-up
- **Base URL:** `https://<project-ref>.supabase.co/auth/v1`
- **Endpoints:**
  - `/signup`
  - `/token`
  - `/user`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Local auth deferred
- **Known limitations:**
  - Enable RLS on every table before exposing anon key

### sentry - Sentry
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://docs.sentry.io/platforms/python/integrations/fastapi/  |  **Register:** https://sentry.io/signup/
- **Base URL:** `per-project DSN`
- **Endpoints:**
  - `SDK ingestion`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Local logs + Prometheus alerts; self-hosted GlitchTip
- **Known limitations:**
  - Single user on free

### prometheus_grafana - Prometheus + Grafana (self-hosted OSS) / Grafana Cloud Free
- **Status:** PREPARED
- **Docs:** https://prometheus.io/docs/  |  **Register:** none for self-hosted; https://grafana.com/auth/sign-up for Cloud
- **Base URL:** `http://localhost:9090 (Prometheus), http://localhost:3001 (Grafana) via docker compose --profile monitoring`
- **Endpoints:**
  - `Backend exposes /metrics`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Grafana Cloud Free
- **Known limitations:**
  - Requires Docker Desktop (optional component)

### github - GitHub (repo, CLI, Actions)
- **Status:** READY
- **Docs:** https://docs.github.com/  |  **Register:** https://github.com/signup
- **Base URL:** `https://api.github.com`
- **Endpoints:**
  - `git push/pull`
  - `Actions CI (.github/workflows/ci.yml)`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** GitLab Free
- **Known limitations:**
  - CI uses ubuntu-latest only to conserve minutes

### vercel - Vercel
- **Status:** RESTRICTED
- **Docs:** https://vercel.com/docs/plans/hobby  |  **Register:** https://vercel.com/signup
- **Base URL:** `N/A`
- **Endpoints:**
  - none
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Cloudflare Pages (free tier, commercial use not restricted in its plan text - UNVERIFIED)
- **Known limitations:**
  - Personal/non-commercial only

### render - Render
- **Status:** RESTRICTED
- **Docs:** https://render.com/docs/free  |  **Register:** https://dashboard.render.com/register
- **Base URL:** `N/A`
- **Endpoints:**
  - none
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Run workers locally on your PC during prototyping
- **Known limitations:**
  - Cannot host always-on schedulers/workers for free
  - Keep-alive pinging is discouraged by Render

### cloudflare_pages - Cloudflare Pages
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://developers.cloudflare.com/pages/platform/limits/  |  **Register:** https://dash.cloudflare.com/sign-up
- **Base URL:** `N/A`
- **Endpoints:**
  - none
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Vercel Hobby (non-commercial)
- **Known limitations:**
  - Next.js SSR needs the OpenNext/Workers adapter

### ngrok - ngrok
- **Status:** WAITING FOR ACCOUNT
- **Docs:** https://ngrok.com/docs/pricing-limits/free-plan-limits  |  **Register:** https://dashboard.ngrok.com/signup
- **Base URL:** `N/A`
- **Endpoints:**
  - none
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Cloudflare Tunnel (free)
- **Known limitations:**
  - Exposes your localhost publicly - never tunnel the backend with real credentials loaded

### finbert - ProsusAI/finbert (Hugging Face)
- **Status:** PREPARED
- **Docs:** https://huggingface.co/ProsusAI/finbert  |  **Register:** none (public model)
- **Base URL:** `https://huggingface.co`
- **Endpoints:**
  - `Local inference via transformers pipeline`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Ollama local LLM for classification
- **Known limitations:**
  - English only
  - Trained on older financial news - evaluate on our labelled set

### ollama - Ollama
- **Status:** READY
- **Docs:** https://github.com/ollama/ollama/blob/main/docs/api.md  |  **Register:** none
- **Base URL:** `http://127.0.0.1:11434`
- **Endpoints:**
  - `/api/tags`
  - `/api/generate`
  - `/api/chat`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** FinBERT + rules
- **Known limitations:**
  - Needs ~6-8 GB RAM for 3B models

### mcp_fred - Federal Reserve Bank of St. Louis - FRED MCP Connector
- **Status:** PREPARED
- **Docs:** https://fred.stlouisfed.org/help/data/connecting-fred-to-ai-services/fred-mcp-connector  |  **Register:** Sign up at connect time (separate free FRED MCP account)
- **Base URL:** `https://mcp.stlouisfed.org`
- **Endpoints:**
  - `search series, series metadata, observations, download link, graph`
- **Historical coverage:** As FRED
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** Our own FRED connector
- **Known limitations:**
  - Development/research aid only - never part of the production pipeline

### mcp_supabase - Supabase (official MCP server)
- **Status:** PREPARED
- **Docs:** https://supabase.com/docs/guides/getting-started/mcp  |  **Register:** Supabase account
- **Base URL:** `https://mcp.supabase.com/mcp?project_ref=<id>&read_only=true`
- **Endpoints:**
  - `DB, docs, logs tools`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** None needed
- **Known limitations:**
  - Use read_only=true and project_ref scoping
  - Prompt-injection risk: keep manual tool approval on; never point at production data

### mcp_github - GitHub (official github-mcp-server)
- **Status:** RESTRICTED
- **Docs:** https://github.com/github/github-mcp-server  |  **Register:** GitHub account + fine-grained PAT
- **Base URL:** `https://api.githubcopilot.com/mcp/ (remote) or ghcr.io/github/github-mcp-server (local Docker)`
- **Endpoints:**
  - `Toolsets: repos, issues, pull_requests, actions (use --read-only)`
- **Historical coverage:** N/A
- **Point-in-time:** N/A  |  **Survivorship-bias-free:** N/A
- **Alternative:** gh CLI (Claude Code can call it directly)
- **Known limitations:**
  - Local server needs Docker
  - Use fine-grained PAT scoped to this repo, read-only by default
