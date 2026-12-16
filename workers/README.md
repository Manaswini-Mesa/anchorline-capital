# workers/
- `market_calendar.py`: US/Eastern time, NYSE sessions, holidays, `trading_days_after()` (future 3-day hold rule)
- `jobs.py`: job registry, file locks (no duplicate runs), heartbeats, retries, failed-job queue, run history
- `definitions.py`: 7 placeholder jobs, **all disabled**. Trading/order jobs are rejected by `register()`
- `scheduler.py`: APScheduler (coalesced catch-up, `max_instances=1`). Refuses to start unless `SCHEDULER_ENABLED=true`

State files live in `data/reports/jobs/` (git-ignored).
