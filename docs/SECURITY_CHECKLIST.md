# Security Checklist

## Secrets
- [x] `.env`, `*.pem`, `*.key`, credentials/token JSON, `.mcp.json` in `.gitignore`
- [x] `.env.example` contains names only
- [x] Settings use `SecretStr`. `/health/config` returns booleans only
- [x] Log redaction for keys/tokens/passwords/webhook URLs (tested)
- [x] Connection scripts print status only
- [x] `scripts/validate_env.py` never prints values; flags live-trading or public service-role keys
- [x] pre-commit: detect-secrets (baseline), detect-private-key, block `.env` commits
- [ ] **You:** run `pre-commit install` after `git init`
- [ ] **You:** store real key values in a password manager

## Trading safety
- [x] Alpaca paper URL enforced; live URL/flag/SIP feed rejected (tested)
- [x] Read-only wrapper: no submit/replace/cancel available (tested)
- [x] Trading/order jobs cannot be registered (tested). Scheduler refuses to start in Phase 1
- [x] Notifications hard-disabled (`NOTIFICATIONS_ENABLED=false`)

## Application
- [x] CORS limited to the frontend origin, GET only
- [x] Audit log: append-only, hash-chained, tamper detection (tested)
- [x] Supabase: anon key in browser only. **Enable RLS on every table** before exposing (Phase 2)
- [ ] Authentication/authorisation: Supabase Auth prepared. Enforce on every non-health route when real endpoints are added
- [x] Local services in docker-compose bind to 127.0.0.1 only
- [x] Scrapers never send cookies/credentials and stop at paywalls/CAPTCHAs/logins

## Supply chain
- [x] CI: Ruff, pytest, pip-audit, npm audit, Semgrep (`p/python`, `p/secrets`, `p/typescript`), secret scan
- [x] Dependabot weekly updates
- [x] MLflow telemetry disabled. Models never auto-download (HF offline flags)
- [ ] **You:** review Dependabot PRs monthly

## AI-agent boundaries
- [x] MCP servers documented as dev-only, read-only, scoped
- [ ] **You:** keep Claude Code permission prompts on. Never paste keys into chats
