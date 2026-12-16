# Infrastructure Readiness

| Area | What exists | Verified | Status |
|---|---|---|---|
| Project structure | frontend, backend, integrations, database, data, models, workers, scripts, tests, docs, configs | ✔ | PREPARED (synced to your PC) |
| Backend API | FastAPI health, config, DB, metrics endpoints | 52 tests ✔ | PREPARED |
| Frontend | Next.js verification page (backend status via TanStack Query + Zod, Recharts, TanStack Table v9, RHF form) | typecheck, lint, build ✔ | PREPARED |
| Connectors | 38 registry entries; code for SEC, Alpaca (read-only paper), FRED/ALFRED, BLS, BEA, Census, Treasury, CFTC, FINRA, GDELT, Finnhub, Alpha Vantage, Marketaux, NewsAPI, Nasdaq, Supabase, RSS, Telegram/Discord/Resend/MailerSend/Gmail | Offline mocks ✔ | PREPARED / WAITING (see registry) |
| Scraping framework | Policy gate, robots, cache, retries, extraction, dedupe, health | Fixture tests ✔ | PREPARED |
| Historical data | Parquet store, provenance, PIT view, snapshots, Pandera, missing-data reports | Tests ✔ | PREPARED |
| AI/NLP | Model config, explicit download + SHA manifest, fallback chain, JSON schemas, inference log, eval harness + MLflow | Tests ✔ (PyTorch not in sandbox) | PREPARED |
| Database | SQLAlchemy engine (pooler-friendly), Alembic (no tables), pgvector + FTS check | Code ✔ | WAITING FOR ACCOUNT |
| Workers | APScheduler (ET), NYSE calendar, locks, heartbeats, retries, failed queue, catch-up | Tests ✔ | PREPARED (disabled) |
| Monitoring | Prometheus metrics, alert rules, Grafana provisioning, Sentry hook, OpenTelemetry hook | Metrics test ✔ | PREPARED |
| Security | Redaction, audit chain, pre-commit, detect-secrets baseline, CI (pip-audit, npm audit, Semgrep) | Tests ✔ | PREPARED |

## Hosting limits for always-on background work
| Option | Free? | Always-on workers? | Verdict |
|---|---|---|---|
| Your PC (Task Scheduler / terminal) | Yes | Only while PC is on and awake | **Recommended for Phase 2 prototyping** |
| Render free web service | Yes | No. Sleeps after 15 min idle; background workers & cron have **no free plan** | Not suitable for schedulers |
| Vercel Hobby | Yes | No (serverless; non-commercial only) | Frontend only |
| GitHub Actions (scheduled workflow) | 2,000 min/month on private repos | Short periodic jobs only; can be delayed | Possible for light daily jobs |
| Supabase | Yes | DB only. Pauses after ~1 week of low activity | Keep light daily activity or expect manual resume |

## Backup & disaster recovery
- **Code:** GitHub is the backup. Push regularly.
- **Parquet data:** `data/processed` + `data/snapshots` manifests. Copy to an external drive or cloud folder weekly. Snapshots let you prove which data a backtest used.
- **Supabase Free:** no automatic backups. Run `pg_dump` manually before schema changes:
  `pg_dump "%DATABASE_URL%" -Fc -f backups\anchorline-YYYYMMDD.dump`. Restore with `pg_restore -d <url> file.dump`. (Needs PostgreSQL client tools.)
- **Secrets:** keep a copy of `.env` values in a password manager. Never in git.
- **Recovery drill:** fresh clone → `03-setup-project.ps1` → restore `.env` → `check_connections.py`.
