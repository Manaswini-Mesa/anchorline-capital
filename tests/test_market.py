from datetime import datetime, timezone

from trader.market import WEIGHTS, news_by_symbol, score_symbol

NOW = datetime(2026, 12, 17, 15, 0, tzinfo=timezone.utc)


def _news(raw, hours_ago=1, trust=1.0):
    at = datetime(2026, 12, 17, 15 - hours_ago, 0, tzinfo=timezone.utc).isoformat()
    return {"raw": raw, "trust": trust, "at": at}


def test_weights_sum_to_one():
    assert abs(sum(WEIGHTS.values()) - 1) < 1e-9


def test_neutral_without_information():
    r = score_symbol([], None, None, None, None, NOW)
    assert r["score"] == 50 and r["view"] == "NEUTRAL"


def test_good_news_and_momentum_are_bullish():
    r = score_symbol([_news(3), _news(2.5)], 1.5, 4.0, 3.0, 2.0, NOW)
    assert r["score"] > 60 and r["view"] == "BULLISH"


def test_bad_news_and_falling_price_are_bearish():
    r = score_symbol([_news(-3)], -2.0, -5.0, -4.0, 2.0, NOW)
    assert r["score"] < 40 and r["view"] == "BEARISH"


def test_score_stays_in_range():
    r = score_symbol([_news(9)] * 20, 50, 80, 60, 30, NOW)
    assert 0 <= r["score"] <= 100


def test_old_news_counts_less_and_low_trust_counts_less():
    fresh = score_symbol([_news(3, hours_ago=1)], 0, 0, 0, 1, NOW)["score"]
    stale = score_symbol([_news(3, hours_ago=14)], 0, 0, 0, 1, NOW)["score"]
    distrusted = score_symbol([_news(3, hours_ago=1, trust=0.3)], 0, 0, 0, 1, NOW)["score"]
    assert fresh > stale and fresh > distrusted


def test_news_grouping_skips_broad_articles():
    arts = [
        {
            "symbols": ["AAPL"],
            "headline": "Apple raises guidance",
            "source": "benzinga",
            "created_at": NOW.isoformat(),
        },
        {
            "symbols": ["A", "B", "C", "D", "E"],
            "headline": "Market wrap",
            "source": "x",
            "created_at": NOW.isoformat(),
        },
    ]
    g = news_by_symbol(arts, {})
    assert list(g) == ["AAPL"] and g["AAPL"][0]["raw"] > 0
