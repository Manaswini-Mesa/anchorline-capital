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

> **Nothing is READY yet.** Nothing has been installed or tested on your PC so far: the read-only inspection script hasn't been run. The "Sandbox" column shows what was actually installed and passed tests in the Linux build sandbox (52 automated tests, lint, a production frontend build).

## 1. Local development tools (Windows)
| Component | What it does (plain English) | Sandbox | Status |
|---|---|---|---|
| Windows PowerShell | The command line you run setup scripts in | n/a | NOT TESTED |
| Python 3.10–3.13 (3.12 recommended) | Runs the backend, data pipelines and AI code | 3.12 ✔ | NOT TESTED |
| Node.js LTS + npm | Runs and builds the web frontend | Node 22 ✔ | NOT TESTED |
| Git | Version control — tracks every change to the code | ✔ | NOT TESTED |
| GitHub CLI (`gh`) | Talk to GitHub from the terminal (create repo, view CI) | — | NOT TESTED |
| VS Code | Code editor (settings + recommended extensions included) | — | NOT TESTED |
| Claude Code CLI | AI coding assistant in the terminal | — | RESTRICTED (free to install; **use requires a paid Claude plan**) |
| Postman | Click-to-test APIs | — | NOT TESTED (free alternatives ready: `tests/api.http`, FastAPI `/docs`, Bruno) |
| Docker Desktop (optional) | Runs local Postgres/Redis/Grafana containers | — | NOT TESTED |
| WSL2 (optional) | Linux inside Windows — needed by Docker and some Linux-only tools | — | NOT TESTED |
| Ollama | Runs small open-source LLMs locally, free | client lib ✔ | NOT TESTED |

## 2. Frontend (verification scaffold only)
| Component | Purpose | Version verified | Status |
|---|---|---|---|
| Next.js | React framework (pages, routing, build) | 16.5.2 | PREPARED |
| React | UI library | 19.3.1 | PREPARED |
| TypeScript | Typed JavaScript — catches bugs before running | 5.9.3 | PREPARED |
| Tailwind CSS | Utility-class styling | 4.3.3 | PREPARED |
| shadcn/ui | Copy-in UI components (Card, Badge, Button set up by hand; add more with `npx shadcn add`) | config + 3 components | PREPARED |
| Recharts | Charts | 3.11.3 | PREPARED |
| TanStack Table | Headless data tables (**v9 API: `useTable`**) | 9.3.1 | PREPARED |
| TanStack Query | Server-state fetching/caching | 5.108.7 | PREPARED |
| Zod | Runtime validation of API responses and forms | 4.6.7 | PREPARED |
| React Hook Form | Forms (with `@hookform/resolvers/zod`) | 7.93.0 | PREPARED |
| Lucide | Icons | 1.93.0 | PREPARED |
| Playwright | Browser end-to-end tests (`npm run test:e2e`) | 1.66.0 | NOT TESTED (browser download blocked in sandbox; run `npx playwright install chromium` on your PC) |
| Supabase JS SDK | Browser client (anon key only) | 2.120.1 | PREPARED |

Build check in sandbox: `tsc --noEmit` ✔, `eslint` ✔, `next build` ✔ (fonts bundled via the `geist` package so builds work offline).

## 3. Backend
| Component | Purpose | Version | Status |
|---|---|---|---|
| FastAPI + Uvicorn | Web API + server (`/health`, `/health/config`, `/health/db`, `/metrics`) | 0.168.1 / 0.57.0 | PREPARED |
| Pydantic + pydantic-settings | Data validation; settings from `.env` (secrets as `SecretStr`) | 2.14.4 / 2.16.4 | PREPARED |
| SQLAlchemy + Alembic + psycopg 3 | Database toolkit, migrations (empty), Postgres driver | 2.1.10 / 1.20.1 / 3.3.10 | PREPARED |
| HTTPX + Requests | HTTP clients | 0.28.1 / 2.34.2 | PREPARED |
| Tenacity | Retries with exponential backoff | 9.2.1 | PREPARED |
| structlog | Structured JSON logs (`LOG_JSON=true`) + secret redaction filter | 26.1.0 | PREPARED |
| APScheduler | Job scheduler (US/Eastern) — **disabled** (`SCHEDULER_ENABLED=false`) | 3.11.3 | PREPARED |
| pytest + respx | Tests (52 passing offline; live tests opt-in with `-m live`) | 9.2.0 | PREPARED |
| Ruff | Python lint + format | 0.17.7 | PREPARED |

## 4. Data, storage and validation
| Component | Purpose | Version | Status |
|---|---|---|---|
| Pandas / NumPy | Tables and maths | 3.1.2 / 2.5.5 | PREPARED |
| PyArrow (Parquet) | Columnar files for historical data (`data/processed`) | 26.0.1 | PREPARED |
| Pandera | Schema validation of every dataset before storage | 0.36.0 | PREPARED |
| exchange_calendars | NYSE holidays/early closes; trading-day maths | 4.13.4 | PREPARED |
| Supabase (Postgres, Auth, Storage) | Hosted DB/auth/files | — | WAITING FOR ACCOUNT |
| pgvector | Vector search inside Postgres (check: `app.db.session.extensions()`) | 0.5.1 (client) | WAITING FOR ACCOUNT |
| PostgreSQL full-text search | Built into Postgres; checked by `extensions()` | — | WAITING FOR ACCOUNT |
| Local Postgres + pgvector (docker-compose) | Free offline alternative to Supabase | image `pgvector/pgvector:pg16` | NOT TESTED |
| Redis (optional) | Queue/cache for Celery later | compose profile `queue` | NOT TESTED |

## 5. Scraping and extraction (nothing is scraped in Phase 1)
| Component | Purpose | Version | Status |
|---|---|---|---|
| Beautiful Soup, lxml | HTML parsing | 4.15.0 / 6.2.1 | PREPARED |
| Feedparser | RSS/Atom feeds | 6.0.14 | PREPARED |
| Trafilatura | Main-text + metadata extraction | 2.4.0 | PREPARED |
| Dateparser | Normalise publication dates to UTC | 1.5.1 | PREPARED |
| Extruct | JSON-LD (headline, author, datePublished) | 0.18.0 | PREPARED |
| Polite fetcher framework | Allowlist, robots.txt, rate limits, retries, HTTP cache with ETag/Last-Modified, health tracking, hard stop on paywalls/logins/CAPTCHAs | `integrations/scraping/` | PREPARED |
| Scrapy | Large crawls (optional) | optional deps | PREPARED |
| Playwright (Python) | JavaScript-rendered pages (optional, ~300 MB browser) | optional deps | PREPARED |
| Crawl4AI | Optional LLM-oriented crawler | commented out | NOT TESTED (evaluate first) |

## 6. AI / NLP / ML
| Component | Purpose | Version | Status |
|---|---|---|---|
| PyTorch (CPU) | Deep-learning runtime for FinBERT | — | NOT TESTED (CPU wheel host blocked in sandbox; installs on your PC via `-WithML`) |
| Hugging Face Transformers | Model loading/inference (offline-only by default) | 5.27.1 | PREPARED |
| FinBERT (`ProsusAI/finbert`) | Financial sentiment model (~440 MB, manual download + SHA-256 manifest) | — | PREPARED |
| spaCy (+ `en_core_web_sm`) | Entity extraction | 3.8.21 | PREPARED |
| scikit-learn / Statsmodels | Classic ML / econometrics | 1.10.0 / 0.15.0 | PREPARED |
| XGBoost / LightGBM | Gradient-boosted trees | 3.4.1 / 4.7.0 | PREPARED |
| MLflow (skinny) | Experiment tracking (local file `mlflow.db`, telemetry **disabled**) | 3.18.1 | PREPARED |
| DVC | Data versioning (optional, heavy) | optional deps | PREPARED |
| Ollama runtime | Local LLM fallback | client 0.6.5 | NOT TESTED |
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
| pre-commit | Ruff, detect-secrets, private-key + large-file checks, blocks `.env` | PREPARED |
| detect-secrets | Secret scanning (baseline: 2 intentional test fixtures) | PREPARED |
| pip-audit / npm audit | Dependency vulnerability scans (in CI) | PREPARED |
| Semgrep | Static analysis (runs in GitHub Actions; limited native Windows support) | PREPARED |
| Dependabot | Weekly dependency update PRs | PREPARED |

## 9. Deployment tooling (nothing deployed)
See `DEPLOYMENT_READINESS.md`. GitHub/Actions: NOT TESTED · Vercel: RESTRICTED · Render: RESTRICTED · Cloudflare Pages: WAITING FOR ACCOUNT · ngrok: WAITING FOR ACCOUNT.

## 10. Separation of concerns
- **Production platform** = everything in this repo (backend, workers, connectors).
- **Development tools** = Claude Code, MCP servers, Postman/Bruno. They never receive production or trading credentials (see `MCP_AND_PLUGIN_REGISTER.md`).
