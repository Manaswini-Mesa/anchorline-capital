from datetime import date

import pytest

from workers import jobs
from workers.market_calendar import is_trading_day, market_hours, trading_days_after


def test_nyse_holidays():
    assert not is_trading_day(date(2026, 12, 25))  # Christmas
    assert is_trading_day(date(2026, 12, 24))
    assert not is_trading_day(date(2026, 12, 19))  # Saturday


def test_three_trading_days_after_skips_weekend_and_holiday():
    assert trading_days_after(date(2026, 12, 23), 3) == date(2026, 12, 29)


def test_market_hours_eastern():
    o, c = market_hours(date(2026, 12, 16))
    assert (o.hour, o.minute, c.hour) == (9, 30, 16)


def test_trading_jobs_prohibited():
    with pytest.raises(ValueError):
        jobs.register(jobs.JobSpec("x", lambda: None, "", {}, tags=["orders"]))


def test_all_jobs_disabled_in_phase1():
    from workers import definitions  # noqa: F401

    assert jobs.REGISTRY and not any(s.enabled for s in jobs.REGISTRY.values())


def test_failed_job_goes_to_queue_and_lock_prevents_duplicates(tmp_path, monkeypatch):
    monkeypatch.setattr(jobs, "STATE", tmp_path)

    def boom():
        raise RuntimeError("x")

    spec = jobs.JobSpec("t", boom, "", {}, max_attempts=1)
    rec = jobs.run_job(spec)
    assert rec["status"] == "failed" and jobs.failed_jobs()
    with jobs.JobLock("dup"), pytest.raises(RuntimeError):
        jobs.JobLock("dup").__enter__()


def test_scheduler_refuses_when_disabled():
    from workers import scheduler

    with pytest.raises(SystemExit):
        scheduler.main()
