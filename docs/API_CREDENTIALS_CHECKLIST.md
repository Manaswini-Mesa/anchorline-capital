# API Credentials Checklist

**Where keys go:** only in `.env` in the project folder (git-ignored), or `frontend/.env.local` for `NEXT_PUBLIC_*` public values. Never in code, chat, screenshots, GitHub issues or reports. **You do not need to paste any key to Claude.** Fill `.env` yourself in VS Code, then run `python scripts/validate_env.py`, which shows only `<set>`/`<missing>`.

Every item below is free and needs no credit card. Decline any "start trial" or "upgrade" prompt.

## Accounts to create (in suggested order)
| # | Account | Sign-up | Free tier traps to avoid | Fills |
|---|---|---|---|---|
| 1 | GitHub (if you don't have one) | github.com/signup | Keep Actions spending limit at $0 | — (`gh auth login`) |
| 2 | Alpaca **paper** | app.alpaca.markets/signup | Use **Paper** keys only; never fund a live account | `ALPACA_API_KEY_ID`, `ALPACA_API_SECRET_KEY` |
| 3 | FRED | fredaccount.stlouisfed.org → API Keys | — | `FRED_API_KEY` |
| 4 | Supabase | supabase.com/dashboard/sign-up | Free plan; region Mumbai (ap-south-1); save DB password in a password manager | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` |
| 5 | BLS v2 | data.bls.gov/registrationEngine | Renew yearly | `BLS_API_KEY` |
| 6 | BEA | apps.bea.gov/api/signup | — | `BEA_API_KEY` |
| 7 | Census | api.census.gov/data/key_signup.html | — | `CENSUS_API_KEY` |
| 8 | FINRA API Console (Individual) | developer.finra.org | **Public** credential only ($0); paid types exist | `FINRA_CLIENT_ID`, `FINRA_CLIENT_SECRET` |
| 9 | Finnhub *(prototype only)* | finnhub.io/register | Personal-use licence | `FINNHUB_API_KEY` |
| 10 | Marketaux *(optional)* | marketaux.com/register | Licence UNVERIFIED | `MARKETAUX_API_KEY` |
| 11 | Alpha Vantage *(optional)* | alphavantage.co/support/#api-key | Non-commercial, 25/day | `ALPHA_VANTAGE_API_KEY` |
| 12 | NewsAPI *(optional, dev only)* | newsapi.org/register | Never use in production | `NEWSAPI_API_KEY` |
| 13 | Sentry *(optional)* | sentry.io/signup | Decline Business trial | `SENTRY_DSN` |
| 14 | Telegram bot / Discord webhook *(later)* | @BotFather / server settings | — | `TELEGRAM_*`, `DISCORD_WEBHOOK_URL` |
| 15 | Resend or MailerSend *(later)* | resend.com / mailersend.com | MailerSend: decline 14-day trial | `RESEND_API_KEY` / `MAILERSEND_API_KEY` |
| 16 | Google Cloud OAuth *(later, Phase 2+)* | console.cloud.google.com | **Do not enable billing** | `GOOGLE_OAUTH_*` |
| 17 | Vercel / Cloudflare / Render / ngrok *(later)* | — | See DEPLOYMENT_READINESS.md | — |

**No account needed:** SEC EDGAR (just set `SEC_EDGAR_USER_AGENT="Your Name you@email"`), Treasury, CFTC, GDELT, Nasdaq Trader files, exchange calendar.

## Validation flow
```powershell
.venv\Scripts\python scripts\validate_env.py        # set/missing + safety checks (never prints values)
.venv\Scripts\python scripts\check_connections.py   # live connection test per provider
```

## Development vs production separation
| | Local (`.env`) | Deployed (later) |
|---|---|---|
| Where secrets live | `.env` on your PC | Each host's encrypted env-var settings (Vercel/Render/Supabase) |
| Alpaca | Paper keys | Paper keys (live is blocked in code) |
| Supabase key in browser | anon only | anon only. Service-role stays server-side |
| `APP_ENV` | `local` | `staging`/`production` |

## Masking guarantees (tested)
Logs and audit records redact: `api_key=`, `token=`, `secret=`, `password=`, `UserID=`, `registrationkey=`, `Bearer …`, Postgres passwords, Telegram bot tokens, Discord webhook tokens. `/health/config` returns booleans only.
