# Claude Code Handoff - Anchorline Capital Phase 1

Run Claude Code from: C:\Users\Manaswini.C\ai-builds\ANCHORLINE-CAPITAL (Windows PowerShell)

## Rules (do not break)
- Free tiers only. No billing, trials, card details or paid API calls.
- Alpaca PAPER only. Never submit orders. Never use live endpoints.
- Never print, log or commit secrets. Secrets live only in `.env` (git-ignored).
- Never overwrite working installs. Ask before system-level installs, account creation, or OAuth grants.
- No scraping until a domain is approved in `configs/scraper_allowlist.yaml`.
- Do NOT start Phase 2 (product build) without explicit approval.

## DONE (written + tested in a Linux sandbox, NOT yet on this PC)
- Project structure: frontend, backend, integrations, database, data, models, workers, scripts, tests, docs, configs
- Root files: README, .gitignore, .env.example, requirements*.txt, pyproject.toml, docker-compose.yml,
  .pre-commit-config.yaml, .secrets.baseline, .vscode/*, .github/workflows/ci.yml, .github/dependabot.yml
- Backend: FastAPI /health, /health/config, /health/db, /metrics; settings (SecretStr), redacting logs,
  hash-chained audit log, SQLAlchemy + Alembic (no tables), Sentry/OpenTelemetry hooks (off)
- Frontend: Next.js 16 verification page (TanStack Query + Zod, Recharts, TanStack Table v9, RHF form), Playwright e2e test
- Connectors: SEC EDGAR, Alpaca (read-only paper), FRED/ALFRED, BLS, BEA, Census, Treasury, CFTC, FINRA,
  GDELT, Finnhub*, Alpha Vantage*, Marketaux*, NewsAPI*, Nasdaq Trader, Supabase, RSS; notifications
  (Telegram/Discord/Resend/MailerSend/Gmail) hard-disabled. (*restricted licensing)
- Scraping framework (allowlist, robots, rate limit, cache, retries, extraction, dedupe) - nothing approved
- Historical datastore: Parquet, provenance + 4 timestamps, point-in-time view, snapshots, Pandera, missing-data report
- Workers: APScheduler (US/Eastern), NYSE calendar, locks, heartbeats, retries, failed queue - all jobs disabled
- AI: configs/models.yaml, manual FinBERT download + SHA manifest, FinBERT->Ollama->rules fallback, schemas, eval + MLflow
- Registry: configs/integration_registry.yaml (38 providers) -> scripts/build_registry.py generates docs
- 15 docs in docs/ (start: OUTSTANDING_TASKS.md, ENVIRONMENT_SETUP.md)
- Sandbox results: 52 tests pass, ruff clean, frontend typecheck/lint/build pass
- NOT verified anywhere: live API connections, PyTorch install, Playwright browser run

## TO DO (in order)
1. Inspect PC (read-only): `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\setup\01-inspect.ps1`
   -> read scripts\setup\inspect-report.txt; report what exists and what is missing.
2. Install ONLY missing core tools (ask first): Python 3.12, Node LTS, Git, GitHub CLI, VS Code.
   Optional (ask): Postman (or keep Bruno/REST Client), Ollama, Docker Desktop + WSL2.
   Script: scripts\setup\02-install-tools.ps1 (or 00-run-all.ps1 does steps 1-5).
3. Reopen shell; project setup: `scripts\setup\03-setup-project.ps1` (add -WithML only if
   `scripts\setup\ml-hardware-check.py` says RAM/disk are sufficient).
   Must pass: pytest, ruff, build_registry, frontend typecheck/lint/build, validate_env.
4. Git: `git init -b main`; confirm .env NOT staged; `.venv\Scripts\pre-commit install`; first commit
   (ask me for git user.name/email if unset). Do not push.
5. Launch: scripts\dev-backend.ps1 (http://127.0.0.1:8000/health) and scripts\dev-frontend.ps1
   (http://localhost:3000); confirm page shows backend reachable.
6. Playwright: `cd frontend; npx playwright install chromium; npm run build; npm run test:e2e`.
7. Live checks with no keys: `.venv\Scripts\python scripts\check_connections.py` and `pytest -m live`
   (expect SEC needs SEC_EDGAR_USER_AGENT; Treasury, CFTC, GDELT, Nasdaq should be OK).
   If CFTC dataset id 6dca-aqww is wrong, find the correct Legacy COT id on publicreporting.cftc.gov.
8. Guide me through FREE accounts (I type passwords/accept terms myself; I put keys in .env myself):
   Alpaca paper, FRED, Supabase (Free, Mumbai), BLS v2, BEA, Census, FINRA (Public credential),
   optional Finnhub/Marketaux/Alpha Vantage/NewsAPI/Sentry. Set SEC_EDGAR_USER_AGENT to my name+email.
9. After keys: validate_env.py, check_connections.py, Alpaca IEX bars test, Supabase
   `python -c "import sys;sys.path.insert(0,'backend');from app.db.session import extensions;print(extensions())"`.
10. Update configs/integration_registry.yaml setup_status / connection_test_status from real results,
    run scripts\build_registry.py, update docs/MASTER_TECH_STACK.md statuses (READY only when verified on this PC).
11. Produce the final report: installed software + versions, installed packages
    (scripts\setup\04-collect-report.ps1), integrations tested/waiting, free-tier limits, licensing gaps,
    unavailable historical data, hardware needs, exact launch commands, remaining checklist.
12. STOP. Wait for my approval before Phase 2.

## Open items needing a human decision
- Licensing before commercial use: FRED (restricted), Finnhub (prototype), Alpha Vantage + NewsAPI (non-commercial/dev),
  UNVERIFIED: Marketaux, Alpaca data redistribution, Nasdaq Trader, FINRA, Cloudflare Pages, FinBERT licence.
- Data gaps (documented, no free fix): survivorship-free prices, SIP data, earnings calendar/estimates,
  ticker-change history, full-text news archive.
- Delete leftover ANCHORLINE-CAPITAL-phase1.zip (git-ignored).
