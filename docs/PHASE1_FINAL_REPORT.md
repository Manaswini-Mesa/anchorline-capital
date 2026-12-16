# Phase 1 Final Report: Windows PC verification

_Run on 2026-12-16 by Claude Code on the Windows dev PC. Nothing was pushed, no account was created, no paid service was turned on, no order was placed._

## 1. Results
| Check | Result |
|---|---|
| Backend tests (`pytest`) | **57 passed** (52 original + 5 new driver tests) |
| Lint / format (`ruff`) | clean |
| Frontend `typecheck`, `lint`, `build` | pass |
| Browser test (Playwright, Chromium) | **2 / 2 pass** |
| Backend `/health`, `/health/config`, `/health/db` | respond (DB = "DATABASE_URL not set", as expected) |
| Test page at http://localhost:3000 | loads, shows "FastAPI reachable" |
| Commit checks (pre-commit + secret scan) | all pass |
| Git | repo created inside `ANCHORLINE-CAPITAL` (its own repo, separate from the parent `ai-builds` repo); first commit made; `.env` not tracked; **not pushed** |

### Live connections (no key needed)
| Source | Result |
|---|---|
| US Treasury Fiscal Data | OK |
| CFTC Commitments of Traders | OK (dataset id `6dca-aqww` is correct) |
| GDELT | OK, but it returns **429 Too Many Requests** when called in quick bursts; space calls out and back off on 429 |
| Nasdaq Trader symbol files | OK |
| SEC EDGAR | waiting: needs `SEC_EDGAR_USER_AGENT` = your real name + email |
| All others | waiting for free accounts/keys (see section 5) |

## 2. Software on this PC
| Tool | Version | Note |
|---|---|---|
| Windows 11 Home, PowerShell | 5.1 | |
| Python | 3.12.10 | |
| Node.js / npm | 24.21.0 / 11.19.0 | |
| Git | 2.55.0 | git identity set for this repo only: GitHub username + GitHub noreply email |
| GitHub CLI | 2.101.0 | logged in |
| VS Code | 1.147.0 | |
| Claude Code CLI | 2.1.332 | |
| Postman | 12.41.2 | **installed today** |
| Ollama | 0.40.22 | **installer downloading** (2 GB, slow); not installed yet |
| Docker Desktop | not installed | skipped: only ~16 GB free on C:, and Supabase replaces local Postgres |

Hardware: AMD Ryzen AI 5 340 (6 cores), 15.3 GB RAM, Radeon 840M (no CUDA). C: has ~16 GB free; D: 133 GB and E: 150 GB are free. FinBERT and a 3B Ollama model fit. Put Ollama models on D: (`setx OLLAMA_MODELS D:\ollama\models`).

Full package lists: `scripts\setup\packages-report.txt`. System report: `scripts\setup\inspect-report.txt` (both git-ignored).

## 3. Windows Smart App Control (important)
Smart App Control is **ON** and blocks unsigned compiled files. Fixes now in the repo:
| Blocked | Fix |
|---|---|
| SQLAlchemy speed-up DLL | reinstalled as pure Python (built into `03-setup-project.ps1`) |
| Next.js native compiler (SWC) | frontend builds with **webpack + WASM SWC**; `postinstall` script puts it where Next looks; Tailwind via PostCSS |
| pre-commit's `.exe` launchers | hooks run as `python -m ...` |
| psycopg (Postgres driver) DLLs | app falls back to pure-Python **pg8000** with SSL for Supabase (unit-tested) |

**Still blocked, no fallback:** spaCy, scikit-learn, Statsmodels, Scrapy. PyTorch, Transformers (FinBERT), XGBoost, LightGBM, MLflow, DVC, Playwright and all other scraping libraries work.
These blocked libraries run normally on Linux (GitHub Actions, WSL2, or the cloud host that will run the pilot). Turning Smart App Control off would unblock them on this PC, but **Windows cannot turn it back on without a reset**. That is your decision; nothing was changed.

## 4. Free-tier limits and licensing (unchanged; decision needed before any commercial use)
- FRED: non-commercial. Finnhub: prototype only. Alpha Vantage (25/day) and NewsAPI: non-commercial / development only.
- Unverified: Marketaux, Alpaca data redistribution, Nasdaq Trader, FINRA, Cloudflare Pages, FinBERT licence.
- Free hosting (Vercel Hobby, Render free) does not give an always-on worker; see `DEPLOYMENT_READINESS.md`.
- Data gaps with no free fix: delisted-company price history, full-market (SIP) data, earnings calendar, ticker-change history, full-text news archive.

## 5. What you need to do (I can't do these for you)
1. **SEC contact line**: tell me the name + email to use, or put `SEC_EDGAR_USER_AGENT="Your Name you@email"` in `.env`.
2. **Free accounts**: follow `docs/API_CREDENTIALS_CHECKLIST.md` (Alpaca **paper**, FRED, Supabase, BLS, BEA, Census, FINRA Public credential, optional Finnhub/Marketaux/Alpha Vantage/NewsAPI/Sentry). You type your own passwords and paste keys into `.env` yourself. Never paste keys into chat.
3. Then ask Claude to run step 9: `validate_env.py`, `check_connections.py`, the Alpaca IEX bars test and the Supabase `extensions()` check.

## 6. The assignment brief vs this Phase 1 build
The brief (AI EndSem.pdf) needs things Phase 1 doesn't build yet: autonomous news-driven paper trades (at least 20 completed), a daily email to `squad_1@pg27.mesaschool.co` and **reading** emails from it (Gmail API + Google OAuth, or another free mail API), a public live dashboard with three views, and a cost-per-day figure. The brief's dates: submission **13 Dec 2026**, test window **14 to 18 Dec 2026**. Today is **16 Dec 2026**.

## 7. Launch commands
```powershell
powershell -ExecutionPolicy Bypass -File scripts\dev-backend.ps1     # http://127.0.0.1:8000/health
powershell -ExecutionPolicy Bypass -File scripts\dev-frontend.ps1    # http://localhost:3000
.venv\Scripts\python scripts\check_connections.py                    # integration status
cd frontend; npm run test:e2e                                        # browser test
```

## 7b. Keyed connection results (2026-12-16, after keys added)
| Source | Result |
|---|---|
| Alpaca paper | **OK**: account ACTIVE; IEX daily bars returned (read-only, no orders placed) |
| BLS, BEA | **OK** |
| Ollama | **OK**: 0.40.22 installed (hash + signature verified), API reachable; no model pulled yet |
| GDELT doc API | **FAILED**: HTTP 429 even after 45 s back-off; GDELT throttles this whole connection |
| GDELT raw 15-minute files | **OK**: new `gdelt_files` connector, not throttled, live, includes article URLs. Use this for news. |
| SEC EDGAR | waiting: `SEC_EDGAR_USER_AGENT` still holds the example email |
| Supabase (API, Storage, Postgres) | waiting: nothing pasted into those lines |
| Gmail (`EMAIL_FROM`, `GMAIL_APP_PASSWORD`) | waiting: nothing pasted |
| FRED, Census, FINRA | waiting: nothing pasted |
| Finnhub, Alpha Vantage, Marketaux, NewsAPI | lines were edited, but the key is not being read; it appears to sit after the `#` comment |

Also fixed: the SEC contact line (your name + email) was being sent as the User-Agent to **every** API. It now goes only to SEC; all other APIs get a neutral agent (test added).

## 8. Status
Steps 1 to 7 and 10 to 11 of the handoff are done. Step 8 (accounts) and step 9 (keyed checks) are waiting on you. **Phase 2 has not started and won't start without your approval.**
