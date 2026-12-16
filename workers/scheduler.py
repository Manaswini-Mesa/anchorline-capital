"""APScheduler runner (US/Eastern). Refuses to start unless SCHEDULER_ENABLED=true,
and only schedules jobs whose spec.enabled is True (none in Phase 1).

Missed-run recovery: misfire_grace_time + coalesce=True (one catch-up run, not N).
Duplicate prevention: max_instances=1 plus JobLock in workers/jobs.py.

Run (Phase 2+):  python -m workers.scheduler"""

from __future__ import annotations

import logging
import os

from apscheduler.schedulers.blocking import BlockingScheduler

from workers import definitions  # noqa: F401  (registers jobs)
from workers.jobs import REGISTRY, run_job
from workers.market_calendar import ET, is_trading_day, now_et

log = logging.getLogger("scheduler")


def build_scheduler() -> BlockingScheduler:
    sched = BlockingScheduler(
        timezone=ET, job_defaults={"coalesce": True, "max_instances": 1, "misfire_grace_time": 3600}
    )
    for spec in REGISTRY.values():
        if not spec.enabled:
            continue

        def wrapped(spec=spec):
            if spec.trading_days_only and not is_trading_day(now_et().date()):
                log.info("skip %s: not a trading day", spec.name)
                return
            run_job(spec)

        sched.add_job(wrapped, id=spec.name, replace_existing=True, **spec.schedule)
    return sched


def main() -> None:
    if os.getenv("SCHEDULER_ENABLED", "false").lower() != "true":
        raise SystemExit("SCHEDULER_ENABLED is false - background jobs are disabled in Phase 1.")
    s = build_scheduler()
    log.info("starting scheduler with %d jobs", len(s.get_jobs()))
    s.start()


if __name__ == "__main__":
    main()
