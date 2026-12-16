"""US/Eastern time + NYSE (XNYS) trading calendar helpers."""

from __future__ import annotations

from datetime import date, datetime
from zoneinfo import ZoneInfo

import pandas as pd

ET = ZoneInfo("America/New_York")


def _cal():
    import exchange_calendars as xcals

    return xcals.get_calendar("XNYS")


def now_et() -> datetime:
    return datetime.now(ET)


def is_trading_day(d: date) -> bool:
    return bool(_cal().is_session(pd.Timestamp(d)))


def next_trading_day(d: date) -> date:
    return _cal().date_to_session(pd.Timestamp(d), direction="next").date() if not is_trading_day(d) else d


def trading_days_after(d: date, n: int) -> date:
    """The n-th trading session after d (used for the future 3-day max-hold rule)."""
    cal = _cal()
    start = cal.date_to_session(pd.Timestamp(d), direction="next")
    return cal.session_offset(start, n).date()


def market_hours(d: date) -> tuple[datetime, datetime] | None:
    cal = _cal()
    ts = pd.Timestamp(d)
    if not cal.is_session(ts):
        return None
    return (
        cal.session_open(ts).tz_convert(ET).to_pydatetime(),
        cal.session_close(ts).tz_convert(ET).to_pydatetime(),
    )
