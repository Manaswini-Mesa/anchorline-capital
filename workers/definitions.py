"""Placeholder job definitions - ALL DISABLED in Phase 1. Nothing here trades.
Each func is a stub that will call the relevant connector in Phase 2."""

from workers.jobs import JobSpec, register


def _stub(name: str):
    def run():
        return {"note": f"{name}: stub - not implemented in Phase 1"}

    return run


register(
    JobSpec(
        "ingest_sec_filings",
        _stub("sec"),
        "Poll EDGAR for new filings (8/s cap)",
        {"trigger": "interval", "minutes": 10},
        trading_days_only=False,
        tags=["ingestion"],
    )
)
register(
    JobSpec(
        "ingest_macro",
        _stub("macro"),
        "FRED/ALFRED + BLS/BEA/Treasury refresh",
        {"trigger": "cron", "hour": 9, "minute": 5},
        tags=["ingestion"],
    )
)
register(
    JobSpec(
        "ingest_news",
        _stub("news"),
        "GDELT + approved RSS feeds",
        {"trigger": "interval", "minutes": 15},
        trading_days_only=False,
        tags=["ingestion"],
    )
)
register(
    JobSpec(
        "ingest_daily_bars",
        _stub("bars"),
        "Alpaca IEX daily bars after close",
        {"trigger": "cron", "hour": 17, "minute": 30},
        tags=["ingestion"],
    )
)
register(
    JobSpec(
        "validate_data",
        _stub("validate"),
        "Pandera validation + missing-data report",
        {"trigger": "cron", "hour": 18, "minute": 0},
        tags=["quality"],
    )
)
register(
    JobSpec(
        "data_freshness",
        _stub("freshness"),
        "Update freshness metrics/alerts",
        {"trigger": "interval", "minutes": 30},
        trading_days_only=False,
        tags=["monitoring"],
    )
)
register(
    JobSpec(
        "daily_report",
        _stub("report"),
        "Daily investment-team report (Phase 2+)",
        {"trigger": "cron", "hour": 18, "minute": 30},
        tags=["reporting"],
    )
)
