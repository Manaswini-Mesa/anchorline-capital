# Master Technology Stack — Anchorline Capital (Phase 1)

_Last updated 2026-12-16. Infrastructure only — no product features are built._

## How to read the status column
Every component has **exactly one** status. Status describes **your Windows PC**, because that is where the platform will run.

| Status | Meaning |
|---|---|
| READY | Installed **and** verified on your PC |
| PREPARED | Code/config written and verified in the build sandbox, waiting to be installed or connected on your PC |
| WAITING FOR ACCOUNT | You must create a (free) account first |
| WAITING FOR CREDENTIALS | Account exists; key not yet in `.env` |
| RESTRICTED | Usable, but free-tier / licensing limits apply |
| UNAVAILABLE | No acceptable free option |
| NOT TESTED | Not yet verified (mostly: waiting for your PowerShell inspection report) |

> **Verified on your PC on 2026-12-16.** READY means it was installed and tested on the Windows PC (57 automated tests, lint, frontend typecheck/lint/build, 2 Playwright browser tests, live checks for Treasury, CFTC, GDELT and Nasdaq). The "Sandbox" column shows the earlier Linux build-sandbox results.

> **Windows Smart App Control is ON on this PC.** It blocks unsigned compiled files (DLLs, `.node` files, pip's `.exe` launchers). Workarounds now in the repo: SQLAlchemy installed as pure Python (`03-setup-project.ps1`), Next.js built with webpack + the WASM SWC compiler (`frontend/scripts/link-swc-wasm.mjs`), pre-commit hooks run via `python -m`, Postgres via pure-Python `pg8000` when psycopg is blocked. Still **BLOCKED on this PC** with no pure-Python fallback: spaCy, scikit-learn, Statsmodels, Scrapy. They work on Linux (CI, WSL2, a cloud host). Turning Smart App Control off would unblock them, but Windows can't turn it back on without a reset; that is your decision. Re-check any time with `scripts\setup\ml-import-check.py` and `scripts\setup\optional-import-check.py`.

## 1. Local development tools (Windows)
| Component | What it does (plain English) | Sandbox | Status |
|---|---|---|---|
| Windows PowerShell | The command line you run setup scripts in | n/a | READY (5.1) |
| Python 3.10–3.13 (3.12 recommended) | Runs the backend, data pipelines and AI code | 3.12 ✔ | READY (3.12.10) |
| Node.js LTS + npm | Runs and builds the web frontend | Node 22 ✔ | READY (Node 24.21.0, npm 11.19.0) |
| Git | Version control — tracks every change to the code | ✔ | READY (2.55.0) |
| GitHub CLI (`gh`) | Talk to GitHub from the terminal (create repo, view CI) | — | READY (2.101.0, logged in) |
| VS Code | Code editor (settings + recommended extensions included) | — | READY (1.147.0) |
| Claude Code CLI | AI coding assistant in the terminal | — | RESTRICTED (free to install; **use requires a paid Claude plan**) |
| Postman | Click-to-test APIs | — | READY (12.41.2, installed 2026-12-16) |
| Docker Desktop (optional) | Runs local Postgres/Redis/Grafana containers | — | NOT TESTED (skipped: ~16 GB free on C:, not needed with Supabase) |
| WSL2 (optional) | Linux inside Windows — needed by Docker and some Linux-only tools | — | NOT TESTED (present, no distro checked) |
| Ollama | Runs small open-source LLMs locally, free | client lib ✔ | NOT TESTED (2 GB installer downloading; install + `ollama pull` pending) |

## 2. Frontend (verification scaffold only)
| Component | Purpose | Version verified | Status |
|---|---|---|---|
| Next.js | React framework (pages, routing, build) | 16.5.2 | READY (webpack + WASM SWC; see Smart App Control note) |
| React | UI library | 19.3.1 | READY |
| TypeScript | Typed JavaScript — catches bugs before running | 5.9.3 | READY |
| Tailwind CSS | Utility-class styling | 4.3.3 | READY (via @tailwindcss/postcss) |
| shadcn/ui | Copy-in UI components (Card, Badge, Button set up by hand; add more with `npx shadcn add`) | config + 3 components | READY |
| Recharts | Charts | 3.11.3 | READY |
| TanStack Table | Headless data tables (**v9 API: `useTable`**) | 9.3.1 | READY |
| TanStack Query | Server-state fetching/caching | 5.108.7 | READY |
| Zod | Runtime validation of API responses and forms | 4.6.7 | READY |
| React Hook Form | Forms (with `@hookform/resolvers/zod`) | 7.93.0 | READY |
| Lucide | Icons | 1.93.0 | READY |
| Playwright | Browser end-to-end tests (`npm run test:e2e`) | 1.66.0 | READY (Chromium installed; 2/2 e2e tests pass) |
| Supabase JS SDK | Browser client (anon key only) | 2.120.1 | PREPARED |

Build check in sandbox: `tsc --noEmit` ✔, `eslint` ✔, `next build` ✔ (fonts bundled via the `geist` package so builds work offline).

## 3. Backend
| Component | Purpose | Version | Status |
|---|---|---|---|
| FastAPI + Uvicorn | Web API + server (`/health`, `/health/config`, `/health/db`, `/metrics`) | 0.168.1 / 0.57.0 | READY (/health, /health/config, /health/db verified) |
| Pydantic + pydantic-settings | Data validation; settings from `.env` (secrets as `SecretStr`) | 2.14.4 / 2.16.4 | READY |
| SQLAlchemy + Alembic + psycopg 3 | Database toolkit, migrations (empty), Postgres driver | 2.1.10 / 1.20.1 / 3.3.10 | READY (SQLAlchemy pure-Python build; psycopg blocked -> pg8000 fallback) |
| HTTPX + Requests | HTTP clients | 0.28.1 / 2.34.2 | READY |
| Tenacity | Retries with exponential backoff | 9.2.1 | READY |
| structlog | Structured JSON logs (`LOG_JSON=true`) + secret redaction filter | 26.1.0 | READY |
| APScheduler | Job scheduler (US/Eastern) — **disabled** (`SCHEDULER_ENABLED=false`) | 3.11.3 | READY (disabled by design) |
| pytest + respx | Tests (52 passing offline; live tests opt-in with `-m live`) | 9.2.0 | READY (57 offline pass; live: Treasury/CFTC/GDELT pass) |
| Ruff | Python lint + format | 0.17.7 | READY |

## 4. Data, storage and validation
| Component | Purpose | Version | Status |
|---|---|---|---|
| Pandas / NumPy | Tables and maths | 3.1.2 / 2.5.5 | READY |
| PyArrow (Parquet) | Columnar files for historical data (`data/processed`) | 26.0.1 | READY |
| Pandera | Schema validation of every dataset before storage | 0.36.0 | READY |
| exchange_calendars | NYSE holidays/early closes; trading-day maths | 4.13.4 | READY |
| Supabase (Postgres, Auth, Storage) | Hosted DB/auth/files | — | WAITING FOR ACCOUNT |
| pgvector | Vector search inside Postgres (check: `app.db.session.extensions()`) | 0.5.1 (client) | WAITING FOR ACCOUNT |
| PostgreSQL full-text search | Built into Postgres; checked by `extensions()` | — | WAITING FOR ACCOUNT |
| Local Postgres + pgvector (docker-compose) | Free offline alternative to Supabase | image `pgvector/pgvector:pg16` | NOT TESTED (no Docker) |
| Redis (optional) | Queue/cache for Celery later | compose profile `queue` | NOT TESTED (no Docker) |

## 5. Scraping and extraction (nothing is scraped in Phase 1)
| Component | Purpose | Version | Status |
|---|---|---|---|
| Beautiful Soup, lxml | HTML parsing | 4.15.0 / 6.2.1 | READY |
| Feedparser | RSS/Atom feeds | 6.0.14 | READY |
| Trafilatura | Main-text + metadata extraction | 2.4.0 | READY |
| Dateparser | Normalise publication dates to UTC | 1.5.1 | READY |
| Extruct | JSON-LD (headline, author, datePublished) | 0.18.0 | READY |
| Polite fetcher framework | Allowlist, robots.txt, rate limits, retries, HTTP cache with ETag/Last-Modified, health tracking, hard stop on paywalls/logins/CAPTCHAs | `integrations/scraping/` | PREPARED |
| Scrapy | Large crawls (optional) | optional deps | BLOCKED on this PC (Smart App Control blocks backports.zstd DLL); use Requests/HTTPX fetcher |
| Playwright (Python) | JavaScript-rendered pages (optional, ~300 MB browser) | optional deps | READY (imports; uses the same Chromium) |
| Crawl4AI | Optional LLM-oriented crawler | commented out | NOT TESTED (evaluate first) |

## 6. AI / NLP / ML
| Component | Purpose | Version | Status |
|---|---|---|---|
| PyTorch (CPU) | Deep-learning runtime for FinBERT | — | READY (2.15.0+cpu) |
| Hugging Face Transformers | Model loading/inference (offline-only by default) | 5.27.1 | READY (5.27.1) |
| FinBERT (`ProsusAI/finbert`) | Financial sentiment model (~440 MB, manual download + SHA-256 manifest) | — | PREPARED (download on demand: python -m models.download finbert) |
| spaCy (+ `en_core_web_sm`) | Entity extraction | 3.8.21 | BLOCKED on this PC (Smart App Control blocks thinc DLL) |
| scikit-learn / Statsmodels | Classic ML / econometrics | 1.10.0 / 0.15.0 | BLOCKED on this PC (Smart App Control blocks compiled DLLs) |
| XGBoost / LightGBM | Gradient-boosted trees | 3.4.1 / 4.7.0 | READY (3.4.1 / 4.7.0) |
| MLflow (skinny) | Experiment tracking (local file `mlflow.db`, telemetry **disabled**) | 3.18.1 | READY (3.18.1) |
| DVC | Data versioning (optional, heavy) | optional deps | READY (imports) |
| Ollama runtime | Local LLM fallback | client 0.6.5 | NOT TESTED (runtime install pending) |
| Fallback chain | FinBERT → Ollama → deterministic rules (always works) | tested | PREPARED |

## 7. Workers and automation
| Component | Purpose | Status |
|---|---|---|
| APScheduler runner (`workers/scheduler.py`) | Cron/interval jobs in US/Eastern; coalesced catch-up after missed runs; `max_instances=1` | PREPARED (refuses to start in Phase 1) |
| Job framework (`workers/jobs.py`) | File locks (no duplicate runs), heartbeats, retries, failed-job queue, run history | PREPARED |
| Job definitions | 7 ingestion/quality/report stubs — **all disabled**; trading/order jobs are blocked in code | PREPARED |
| Celery / Prefect / Dagster | Optional orchestrators | PREPARED (optional; not installed by default) |
| Apache Airflow | Orchestrator | UNAVAILABLE on native Windows (WSL2/Docker only) |

## 8. Monitoring and security
| Component | Purpose | Status |
|---|---|---|
| Prometheus metrics (`/metrics`) | API calls by source/status, quota, data freshness, worker heartbeats, DB up | PREPARED |
| Prometheus + Grafana (docker-compose) | Local dashboards/alerts (`configs/alerts.yml`) | NOT TESTED (needs Docker) |
| Sentry | Error monitoring (off until `SENTRY_DSN` set) | WAITING FOR ACCOUNT |
| OpenTelemetry | Optional tracing (`OTEL_ENABLED`) | PREPARED |
| Audit log | Append-only, hash-chained JSONL; tamper detection tested | PREPARED |
| Secret redaction | Masks keys, tokens, DB passwords, Telegram/Discord URLs in all logs | PREPARED |
| pre-commit | Ruff, detect-secrets, private-key + large-file checks, blocks `.env` | READY (hooks run via python -m; all pass) |
| detect-secrets | Secret scanning (baseline: 2 intentional test fixtures) | READY |
| pip-audit / npm audit | Dependency vulnerability scans (in CI) | PREPARED |
| Semgrep | Static analysis (runs in GitHub Actions; limited native Windows support) | PREPARED |
| Dependabot | Weekly dependency update PRs | PREPARED |

## 9. Deployment tooling (nothing deployed)
See `DEPLOYMENT_READINESS.md`. GitHub/Actions: NOT TESTED · Vercel: RESTRICTED · Render: RESTRICTED · Cloudflare Pages: WAITING FOR ACCOUNT · ngrok: WAITING FOR ACCOUNT.

## 10. Separation of concerns
- **Production platform** = everything in this repo (backend, workers, connectors).
- **Development tools** = Claude Code, MCP servers, Postman/Bruno. They never receive production or trading credentials (see `MCP_AND_PLUGIN_REGISTER.md`).
