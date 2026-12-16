# Consolidated Outstanding-Task Checklist

_Updated 2026-12-16 after the Windows PC run. Results: docs/PHASE1_FINAL_REPORT.md._

## A. On your PC (needed to move anything to READY)
- [x] A1. Run `scripts\setup\01-inspect.ps1` (read-only) and tell Claude "done"
- [x] A2. Approve and run `02-install-tools.ps1` for missing tools (Python 3.12, Node LTS, Git, gh, VS Code as needed)
- [x] A3. Reopen PowerShell; run `03-setup-project.ps1` (add `-WithML` if hardware check passes)
- [x] A4. `git init` → `pre-commit install` → first commit (confirm `.env` not staged)
- [x] A5. Launch backend + frontend and see the green status page
- [x] A6. `npx playwright install chromium` and `npm run test:e2e` (Playwright: NOT TESTED until then)
- [ ] A7. Set `SEC_EDGAR_USER_AGENT` to your real name + email

## B. Free accounts → keys into `.env` (no credit card anywhere)
- [ ] B1. Alpaca **paper** keys
- [ ] B2. FRED key
- [ ] B3. Supabase project (Free, ap-south-1) → URL, anon, service-role, `DATABASE_URL` (session pooler)
- [ ] B4. BLS v2, BEA, Census keys
- [ ] B5. FINRA API Console → **Public** credential
- [ ] B6. (optional) Finnhub, Marketaux, Alpha Vantage, NewsAPI (prototype/dev only)
- [ ] B7. (optional) Sentry DSN
- [ ] B8. (later) Telegram/Discord, Resend/MailerSend, Google OAuth (no billing), GitHub repo, Cloudflare/Vercel, ngrok

## C. Verification after keys
- [ ] C1. `validate_env.py` shows no problems
- [x] C2. `check_connections.py`: SEC, Treasury, CFTC, GDELT, Nasdaq should be OK without keys
- [ ] C3. Alpaca paper account + IEX bars OK
- [ ] C4. Supabase API/Storage/Postgres OK; run `extensions()` to confirm pgvector + full-text search
- [ ] C5. Update `configs/integration_registry.yaml` statuses and connection results → `python scripts/build_registry.py`

## D. Licensing / legal (before any commercial use)
- [ ] D1. FRED: commercial use restricted. Prefer BLS/BEA/Treasury primaries or get permission for copyrighted series
- [ ] D2. Finnhub: prototype only. Licence review or replace
- [ ] D3. Alpha Vantage, NewsAPI: non-commercial / dev-only. Never in production
- [ ] D4. Marketaux, Alpaca market-data redistribution, Nasdaq Trader files, FINRA API terms, Cloudflare Pages commercial terms: currently **UNVERIFIED**. Read the terms
- [ ] D5. Vercel Hobby non-commercial; Render free sleeps and has no free workers
- [ ] D6. Approve each scraping source in `configs/scraper_allowlist.yaml` (none approved yet)
- [ ] D7. FinBERT model-card licence check before commercial use

## E. Known data gaps (documented, not solved)
- [ ] E1. No free survivorship-bias-free price history or security master
- [ ] E2. No free consolidated (SIP) data; IEX only
- [ ] E3. No free licensed earnings calendar / consensus estimates
- [ ] E4. No free complete ticker-change history; GICS sectors proprietary (SEC SIC used instead)
- [ ] E5. No free full-text historical news archive

## F. Waiting for your explicit approval
- [ ] F1. **Phase 2: product design/build.** Not started. Claude will not begin until you approve
