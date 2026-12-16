"""Alpaca - https://docs.alpaca.markets/
PAPER TRADING ONLY. Phase 1 exposes READ-ONLY operations; there is deliberately
no submit / replace / cancel function anywhere in this module.

Free Basic market data: real-time IEX only (one exchange), 200 historical
calls/min, WebSocket max 30 symbols, cannot query the latest 15 minutes of SIP.
SIP (consolidated tape, all exchanges) needs a paid plan -> NOT used."""

from __future__ import annotations

from integrations.common.env import env
from integrations.common.result import CheckResult

PAPER_URL = "https://paper-api.alpaca.markets"
LIVE_URL = "https://api.alpaca.markets"
DATA_URL = "https://data.alpaca.markets"
STREAM_IEX = "wss://stream.data.alpaca.markets/v2/iex"
CONFIG = {
    "name": "alpaca",
    "trading_base_url": PAPER_URL,
    "data_base_url": DATA_URL,
    "stream_url": STREAM_IEX,
    "data_feed": "iex",
    "rate_limit": {"calls": 200, "period_s": 60},
    "websocket_symbol_limit": 30,
    "iex_vs_sip": "IEX = one exchange (partial volume). SIP = consolidated tape (paid, not used).",
}


class LiveTradingBlocked(RuntimeError):
    pass


def validate_environment() -> list[str]:
    problems = []
    if (env("ALPACA_PAPER", "true") or "").lower() != "true":
        problems.append("ALPACA_PAPER must be 'true'")
    if (env("ALPACA_BASE_URL", PAPER_URL) or "").rstrip("/") != PAPER_URL:
        problems.append(f"ALPACA_BASE_URL must be {PAPER_URL}")
    if (env("ALPACA_DATA_FEED", "iex") or "").lower() != "iex":
        problems.append("ALPACA_DATA_FEED must be 'iex' (free feed)")
    return problems


class ReadOnlyPaperAccount:
    """Wraps alpaca-py TradingClient(paper=True), exposing ONLY read methods."""

    _ALLOWED = (
        "get_account",
        "get_all_positions",
        "get_orders",
        "get_order_by_id",
        "get_clock",
        "get_calendar",
        "get_all_assets",
        "get_asset",
    )

    def __init__(self):
        problems = validate_environment()
        if problems:
            raise LiveTradingBlocked("; ".join(problems))
        from alpaca.trading.client import TradingClient

        self._c = TradingClient(env("ALPACA_API_KEY_ID"), env("ALPACA_API_SECRET_KEY"), paper=True)

    def __getattr__(self, name):
        if name in self._ALLOWED:
            return getattr(self._c, name)
        raise AttributeError(f"'{name}' is not permitted in Phase 1 (read-only paper access)")


def historical_client():
    from alpaca.data.historical import StockHistoricalDataClient

    return StockHistoricalDataClient(env("ALPACA_API_KEY_ID"), env("ALPACA_API_SECRET_KEY"))


def daily_bars(symbols: list[str], start: str, end: str | None = None):
    from alpaca.data.enums import DataFeed
    from alpaca.data.requests import StockBarsRequest
    from alpaca.data.timeframe import TimeFrame

    req = StockBarsRequest(
        symbol_or_symbols=symbols, timeframe=TimeFrame.Day, start=start, end=end, feed=DataFeed.IEX
    )
    return historical_client().get_stock_bars(req)


def trading_client() -> ReadOnlyPaperAccount:
    return ReadOnlyPaperAccount()


def check() -> CheckResult:
    problems = validate_environment()
    if problems:
        return CheckResult("Alpaca (paper)", "failed", "BLOCKED: " + "; ".join(problems))
    if not (env("ALPACA_API_KEY_ID") and env("ALPACA_API_SECRET_KEY")):
        return CheckResult(
            "Alpaca (paper)",
            "waiting_for_credentials",
            "Set ALPACA_API_KEY_ID / ALPACA_API_SECRET_KEY (paper keys)",
        )
    try:
        acct = ReadOnlyPaperAccount().get_account()
    except Exception as e:  # noqa: BLE001
        return CheckResult("Alpaca (paper)", "failed", type(e).__name__)
    return CheckResult("Alpaca (paper)", "ok", f"paper account status={acct.status}")


def check_market_data() -> CheckResult:
    if not (env("ALPACA_API_KEY_ID") and env("ALPACA_API_SECRET_KEY")):
        return CheckResult("Alpaca data", "waiting_for_credentials", "needs paper keys")
    try:
        bars = daily_bars(["SPY"], start="2024-01-02", end="2024-01-10")
    except Exception as e:  # noqa: BLE001
        return CheckResult("Alpaca data", "failed", type(e).__name__)
    n = len(bars.df) if hasattr(bars, "df") else 0
    return CheckResult("Alpaca data", "ok" if n else "failed", f"IEX historical daily bars: {n} rows")
