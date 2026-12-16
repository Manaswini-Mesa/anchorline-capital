"""Missing-data report: NYSE sessions without bars, per symbol."""

from __future__ import annotations

import pandas as pd


def trading_days(start: str, end: str) -> pd.DatetimeIndex:
    import exchange_calendars as xcals

    sessions = xcals.get_calendar("XNYS").sessions_in_range(start, end)
    idx = pd.DatetimeIndex(sessions)
    return idx.tz_localize(None) if idx.tz is not None else idx


def missing_bars_report(bars: pd.DataFrame, start: str, end: str) -> pd.DataFrame:
    sessions = trading_days(start, end)
    rows = []
    for sym, g in bars.groupby("symbol"):
        d = pd.to_datetime(g["date"])
        if d.dt.tz is not None:
            d = d.dt.tz_localize(None)
        missing = sessions.difference(pd.DatetimeIndex(d.dt.normalize()))
        rows.append(
            {
                "symbol": sym,
                "expected_sessions": len(sessions),
                "present": len(sessions) - len(missing),
                "missing": len(missing),
                "first_missing": missing.min() if len(missing) else None,
            }
        )
    return pd.DataFrame(rows)
