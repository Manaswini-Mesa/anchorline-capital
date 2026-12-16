# Anchorline Capital

AI-powered financial-intelligence and **paper-trading** platform (US equities, $100k virtual capital, 10% max per stock, 3-trading-day max hold, daily reports, full audit trail).

**Current status: Phase 1 — infrastructure only.** No signals, trading logic, dashboards or AI workflows are built. Phase 2 starts only with your explicit approval.

## Layout
```
frontend/      Next.js 16 + React 19 + TS + Tailwind 4 + shadcn/ui + Recharts + TanStack Table/Query + Zod + RHF + Playwright
backend/       FastAPI (health/config/db/metrics), settings, redacting logs, audit log, SQLAlchemy+Alembic (no tables), Parquet datastore
integrations/  SEC, Alpaca (paper, read-only), FRED/ALFRED, BLS, BEA, Census, Treasury, CFTC, FINRA, GDELT, Finnhub*, Alpha Vantage*,
               Marketaux*, NewsAPI*, Nasdaq, Supabase, RSS, notifications (disabled), scraping framework   (*restricted)
workers/       APScheduler (US/Eastern), NYSE calendar, job locks/heartbeats/retries/failed queue - all jobs disabled
models/        Model config, explicit verified downloads, FinBERT->Ollama->rules fallback, JSON schemas, eval harness
data/          raw / processed (Parquet) / snapshots / cache / reports - git-ignored
configs/       integration_registry.yaml (source of truth), scraper_allowlist.yaml, models.yaml, prometheus/grafana/alerts
database/      Supabase setup, migrations, backup/restore
scripts/       setup/ (Windows), dev-backend.ps1, dev-frontend.ps1, check_connections.py, validate_env.py, build_registry.py
tests/         52 offline tests (+ live tests: pytest -m live), api.http
docs/          15 readiness documents - start with docs/OUTSTANDING_TASKS.md
```

## Quick start (Windows PowerShell, in this folder)
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\01-inspect.ps1        # read-only
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\02-install-tools.ps1  # missing tools only, asks first
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\03-setup-project.ps1  # .venv, npm, .env, verification
powershell -ExecutionPolicy Bypass -File scripts\dev-backend.ps1     # http://127.0.0.1:8000/health
powershell -ExecutionPolicy Bypass -File scripts\dev-frontend.ps1    # http://localhost:3000
```
Full guide: `docs/ENVIRONMENT_SETUP.md`.

## Non-negotiables
Free tiers only, no billing. Secrets only in `.env`. Alpaca **paper only**, no orders in Phase 1. No scraping until a source is approved. Every record carries provenance and point-in-time timestamps.
