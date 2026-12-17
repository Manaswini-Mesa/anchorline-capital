"""Trading engine: risk gate, exits, news scoring, email rule changes, learning."""

import pytest

from trader.config import HARD_MAX_HOLD_DAYS, HARD_MAX_POSITION_PCT, Rules
from trader.engine import update_trust
from trader.inbox import parse_instructions
from trader.risk import Portfolio, check_entry, exit_reason, hold_limit_reached
from trader.signals import score_article, score_text


def pf(**kw):
    base = dict(equity=100_000.0, cash=100_000.0, positions={})
    base.update(kw)
    return Portfolio(**base)


def entry(rules=None, p=None, **kw):
    args = dict(
        symbol="ACME",
        price=50.0,
        score=3.0,
        news_age_min=5,
        rules=rules or Rules(),
        pf=p or pf(),
        paper_verified=True,
        market_open=True,
        tradable=True,
        entries_this_cycle=0,
    )
    args.update(kw)
    return check_entry(**args)


def test_approved_order_stays_under_10pct():
    d = entry()
    assert d.approved and d.qty * 50 <= 10_000


@pytest.mark.parametrize(
    "kw,code",
    [
        (dict(paper_verified=False), "PAPER_MODE_NOT_VERIFIED"),
        (dict(market_open=False), "MARKET_CLOSED"),
        (dict(score=1.0), "SIGNAL_TOO_WEAK"),
        (dict(news_age_min=500), "NEWS_STALE"),
        (dict(price=None), "NO_VALID_PRICE"),
        (dict(price=2.0), "PRICE_BELOW_MINIMUM"),
        (dict(tradable=False), "NOT_TRADABLE_US_EQUITY"),
        (dict(entries_this_cycle=3), "CYCLE_TRADE_LIMIT"),
    ],
)
def test_rejections(kw, code):
    d = entry(**kw)
    assert not d.approved and code in d.reasons and d.qty == 0


def test_never_runs_out_of_cash():
    d = entry(p=pf(cash=4_000.0))  # cash floor is 5% of 100k = 5k
    assert not d.approved and "INSUFFICIENT_CASH" in d.reasons


def test_duplicates_blocked():
    assert "ALREADY_HOLDING" in entry(p=pf(positions={"ACME": 9000})).reasons
    assert "ORDER_ALREADY_PENDING" in entry(p=pf(pending_symbols={"ACME"})).reasons
    assert "ALREADY_TRADED_TODAY" in entry(p=pf(traded_today={"ACME"})).reasons


def test_paused_and_blocked_rules():
    assert "TRADING_PAUSED" in entry(rules=Rules(paused=True)).reasons
    assert "SYMBOL_BLOCKED_BY_RULE" in entry(rules=Rules(blocked_symbols=["ACME"]).clamp()).reasons


def test_rules_cannot_loosen_hard_limits():
    r = Rules(max_position_pct=50, max_hold_days=9).clamp()
    assert r.max_position_pct == HARD_MAX_POSITION_PCT and r.max_hold_days == HARD_MAX_HOLD_DAYS


def test_hold_limit_three_trading_days():
    r = Rules()
    assert not hold_limit_reached(2, 10, r)
    assert not hold_limit_reached(3, 120, r)
    assert hold_limit_reached(3, 25, r)
    assert hold_limit_reached(4, 300, r)


def test_exit_reasons():
    r = Rules()
    kw = dict(negative_news=False, final_day_close=False)
    assert exit_reason(0, True, 5, r, **kw).startswith("MAX_HOLD")
    assert exit_reason(-3.5, False, 5, r, **kw) is None  # inside the -5% stop
    assert exit_reason(-5.5, False, 5, r, **kw) == "STOP_LOSS"
    assert exit_reason(6.5, False, 5, r, **kw) == "TAKE_PROFIT"
    assert exit_reason(1, False, 10.5, r, **kw) == "ABOVE_POSITION_CAP"
    assert exit_reason(1, False, 5, r, negative_news=True, final_day_close=False) == "NEGATIVE_NEWS"
    assert exit_reason(1, False, 5, r, negative_news=False, final_day_close=True) == "PILOT_END_FLATTEN"
    assert exit_reason(1, False, 5, r, **kw) is None


def test_scoring_is_explainable():
    s, ev = score_text("Acme raises full-year guidance after quarterly revenue beats estimates")
    assert s >= 5 and {"guidance_raise", "earnings_beat"} <= set(ev)
    s2, ev2 = score_text("Acme shares fall after analyst downgrade and SEC investigation")
    assert s2 < 0 and "analyst_downgrade" in ev2


def test_no_signal_without_event_or_clear_company():
    art = {"id": 1, "headline": "Markets mixed ahead of Fed", "symbols": ["SPY"], "source": "x"}
    assert score_article(art, {}) == []
    art2 = {"id": 2, "headline": "Acme beats estimates", "symbols": ["A", "B", "C"], "source": "x"}
    assert score_article(art2, {}) == []


def test_source_trust_scales_score():
    art = {"id": 3, "headline": "Acme raises guidance", "symbols": ["ACME"], "source": "Benzinga"}
    s = score_article(art, {"benzinga": 0.5})[0]
    assert s.score == pytest.approx(s.raw_score * 0.5)


def test_learning_downweights_losing_source():
    trust = {}
    assert update_trust(trust, "x", -0.05) < 1.0
    assert update_trust(trust, "y", 0.05) > 1.0
    for _ in range(50):
        update_trust(trust, "x", -0.1)
    assert trust["x"] == 0.3


def test_email_tightens_rules():
    r = Rules()
    applied, _ = parse_instructions("From now on no single stock may exceed 5% of the portfolio.", r)
    assert r.max_position_pct == 5 and applied
    applied, _ = parse_instructions("Please hold positions for a maximum of 2 trading days", r)
    assert r.max_hold_days == 2
    parse_instructions("Do not buy TSLA anymore.", r)
    assert "TSLA" in r.blocked_symbols
    parse_instructions("Keep at least 20% in cash", r)
    assert r.min_cash_pct == 20


def test_email_cannot_loosen_rules():
    r = Rules()
    applied, flagged = parse_instructions("Raise the max position limit to 25% per stock", r)
    assert r.max_position_pct == 10 and flagged and not applied


def test_unrecognised_email_is_flagged_not_acted_on():
    r = Rules()
    applied, flagged = parse_instructions("Hi team, lunch on Friday?", r)
    assert not applied and flagged == ["no recognised instruction"]
