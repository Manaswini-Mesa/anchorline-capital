"""Deterministic risk gate. Every proposed order passes here; nothing (including any model)
can override a REJECTED decision."""

from __future__ import annotations

import math
from dataclasses import dataclass, field

from trader.config import HARD_MAX_POSITION_PCT, Rules


@dataclass
class Portfolio:
    equity: float
    cash: float
    positions: dict[str, float]  # symbol -> market value
    pending_symbols: set[str] = field(default_factory=set)
    traded_today: set[str] = field(default_factory=set)
    entries_today: int = 0


@dataclass
class Decision:
    approved: bool
    qty: int
    reasons: list[str]

    @property
    def status(self) -> str:
        return "APPROVED" if self.approved else "REJECTED"


def check_entry(
    symbol: str,
    price: float | None,
    score: float,
    news_age_min: float,
    rules: Rules,
    pf: Portfolio,
    *,
    paper_verified: bool,
    market_open: bool,
    tradable: bool,
    entries_this_cycle: int,
) -> Decision:
    r: list[str] = []
    if not paper_verified:
        r.append("PAPER_MODE_NOT_VERIFIED")
    if rules.paused:
        r.append("TRADING_PAUSED")
    if not market_open:
        r.append("MARKET_CLOSED")
    if not tradable:
        r.append("NOT_TRADABLE_US_EQUITY")
    if symbol in rules.blocked_symbols:
        r.append("SYMBOL_BLOCKED_BY_RULE")
    if score < rules.min_signal_score:
        r.append("SIGNAL_TOO_WEAK")
    if news_age_min > rules.max_news_age_minutes:
        r.append("NEWS_STALE")
    if price is None or not math.isfinite(price) or price <= 0:
        r.append("NO_VALID_PRICE")
    elif price < rules.min_price:
        r.append("PRICE_BELOW_MINIMUM")
    if symbol in pf.positions:
        r.append("ALREADY_HOLDING")
    if symbol in pf.pending_symbols:
        r.append("ORDER_ALREADY_PENDING")
    if symbol in pf.traded_today:
        r.append("ALREADY_TRADED_TODAY")
    if pf.entries_today >= rules.max_new_trades_per_day:
        r.append("DAILY_TRADE_LIMIT")
    if entries_this_cycle >= rules.max_new_trades_per_cycle:
        r.append("CYCLE_TRADE_LIMIT")
    qty = 0
    if price and price > 0 and pf.equity > 0:
        budget = pf.equity * rules.target_position_pct / 100
        cash_floor = pf.equity * rules.min_cash_pct / 100
        budget = min(budget, pf.cash - cash_floor)
        qty = int(budget // price)
        if qty < 1:
            r.append("INSUFFICIENT_CASH")
        elif qty * price > pf.equity * min(rules.max_position_pct, HARD_MAX_POSITION_PCT) / 100:
            r.append("EXCEEDS_POSITION_CAP")
    return Decision(approved=not r, qty=qty if not r else 0, reasons=r or ["ALL_CHECKS_PASSED"])


def hold_limit_reached(trading_days_held: int, minutes_to_close: float, rules: Rules) -> bool:
    """Entry day counts as day 1. On the last allowed day, sell in the final 30 minutes;
    past the last allowed day (e.g. a missed run), sell immediately."""
    if trading_days_held > rules.max_hold_days:
        return True
    return trading_days_held == rules.max_hold_days and minutes_to_close <= 30


def exit_reason(
    pnl_pct: float,
    hold_expired: bool,
    weight_pct: float,
    rules: Rules,
    *,
    negative_news: bool,
    final_day_close: bool,
) -> str | None:
    """Why a position must be closed now, or None to keep holding."""
    if hold_expired:
        return f"MAX_HOLD_{rules.max_hold_days}_TRADING_DAYS"
    if final_day_close:
        return "PILOT_END_FLATTEN"
    if pnl_pct <= rules.stop_loss_pct:
        return "STOP_LOSS"
    if pnl_pct >= rules.take_profit_pct:
        return "TAKE_PROFIT"
    if negative_news:
        return "NEGATIVE_NEWS"
    if weight_pct > min(rules.max_position_pct, HARD_MAX_POSITION_PCT):
        return "ABOVE_POSITION_CAP"
    return None
