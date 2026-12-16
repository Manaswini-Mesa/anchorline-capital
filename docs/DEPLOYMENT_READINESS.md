# Deployment Readiness — nothing is deployed (by design)

| Service | Use | Free-tier facts (verified 2026-12-16) | Status |
|---|---|---|---|
| GitHub | Code + CI | Free private repos. Actions: 2,000 min/month for private repos (public repos free); 500 MB artifact/packages storage | NOT TESTED |
| Vercel Hobby | Frontend hosting | **Non-commercial personal use only.** Exceeding limits can pause the team for 30 days | RESTRICTED |
| Cloudflare Pages | Frontend alternative | 500 builds/month, 1 concurrent build, unlimited static bandwidth. Functions share Workers Free 100k req/day. Commercial clause UNVERIFIED | WAITING FOR ACCOUNT |
| Render Free | Backend prototype | **Sleeps after 15 min idle** (~1 min cold start). Ephemeral disk. Free Postgres 1 GB, **expires after 30 days**. **No free background workers or cron jobs** | RESTRICTED |
| Supabase Free | DB/Auth/Storage | 2 active projects; 500 MB DB/project; 1 GB storage; 5 GB egress; **paused after ~1 week of low activity** | WAITING FOR ACCOUNT |
| ngrok Free | Expose localhost for webhook tests | 1 user, 1 dev domain, interstitial warning page on browser traffic | WAITING FOR ACCOUNT |
| Docker Desktop | Local services | Free for personal/education/small business | NOT TESTED |

## API rate limits (summary)
SEC 10/s · FRED 120/min · BLS 500/day · BEA 100/min · Alpaca 200/min (WS 30 symbols) · Finnhub 60/min · Alpha Vantage 25/day · Marketaux 100/day · NewsAPI 100/day (dev only) · Resend 100/day · MailerSend 500/month · Telegram ~1 msg/s per chat · Sentry 5k errors/month.

## Free storage limits
Supabase DB 500 MB + Storage 1 GB · GitHub artifacts 500 MB · Render Postgres 1 GB (30 days) · **Bulk historical data stays in local Parquet** (`data/`), not in Supabase.

## When you approve deployment (Phase 3+), the order will be
1. Push to a private GitHub repo → CI green
2. Supabase project + RLS policies
3. Frontend to Cloudflare Pages (or Vercel Hobby only while strictly non-commercial)
4. Backend: keep on your PC, or Render free for demos only. Workers stay local

Do **not** click any "Upgrade", "Start trial" or "Add payment method" button during setup.
