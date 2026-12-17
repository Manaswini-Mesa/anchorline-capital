"""Market scanner for the trading desk: prices, candles, news and a predictive score per stock.

Sources (all free, keyless beyond the Alpaca paper key):
  - Alpaca market data, IEX feed: snapshots, 5-minute and daily candles
  - Alpaca news (Benzinga newswire): last 24 h of headlines with tagged tickers
  - Anchorline's own event scorer and per-source trust weights (learned from closed trades)

The predictive score (0-100) is a transparent blend, published with its parts:
  news 40%  : event-weighted, trust-weighted, time-decayed news sentiment (24 h)
  momentum 20% : 5-day return
  trend 15% : distance from the 20-day average
  today 15% : today's move
  volume 10% : unusual volume, in the direction of today's move
It ranks stocks for the desk. The trader still opens a position only on a specific
qualifying news event that passes the risk gate. Research signal, not investment advice.
"""

from __future__ import annotations

import math
from collections import defaultdict
from datetime import datetime, timedelta, timezone

from trader.signals import TRUST_DEFAULT, score_text

WATCHLIST = [
    "SPY",
    "QQQ",
    "DIA",
    "IWM",
    "AAPL",
    "MSFT",
    "NVDA",
    "AMZN",
    "GOOGL",
    "META",
    "TSLA",
    "JPM",
    "AVGO",
    "AMD",
    "NFLX",
    "XOM",
    "LLY",
    "V",
    "WMT",
    "BAC",
]
INDEXES = {"SPY": "S&P 500", "QQQ": "Nasdaq 100", "DIA": "Dow 30", "IWM": "Russell 2000"}
MAX_SYMBOLS = 45
MIN_PRICE = 5.0
WEIGHTS = {"news": 0.40, "momentum": 0.20, "trend": 0.15, "today": 0.15, "volume": 0.10}


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _bar(b) -> list:
    """Compact candle: [unix seconds, open, high, low, close, volume]."""
    return [
        int(b.timestamp.timestamp()),
        round(float(b.open), 2),
        round(float(b.high), 2),
        round(float(b.low), 2),
        round(float(b.close), 2),
        int(b.volume),
    ]


def news_by_symbol(articles: list[dict], trust: dict[str, float]) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = defaultdict(list)
    for a in articles:
        syms = [s.upper() for s in a.get("symbols", []) if s and s.isalpha() and len(s) <= 5]
        if not syms or len(syms) > 4:
            continue
        raw, events = score_text(f"{a.get('headline', '')}. {a.get('summary', '')}")
        src = (a.get("source") or "unknown").lower()
        item = {
            "headline": a.get("headline", ""),
            "url": a.get("url", ""),
            "source": src,
            "at": str(a.get("created_at", "")),
            "raw": raw,
            "events": events,
            "trust": trust.get(src, TRUST_DEFAULT),
        }
        for s in syms:
            out[s].append(item)
    return out


def score_symbol(
    news: list[dict],
    chg_pct: float | None,
    ret5: float | None,
    sma_dist: float | None,
    vol_ratio: float | None,
    now: datetime,
) -> dict:
    """Blend the parts into a 0-100 score; each part is squashed to -1..1 first."""
    senti = 0.0
    for n in news:
        try:
            age_h = (now - datetime.fromisoformat(n["at"].replace("Z", "+00:00"))).total_seconds() / 3600
        except ValueError:
            age_h = 12
        senti += n["raw"] * n["trust"] * math.exp(-max(age_h, 0) / 12)  # half-weight after ~8 h
    parts = {
        "news": math.tanh(senti / 3),
        "momentum": math.tanh((ret5 or 0) / 5),
        "trend": math.tanh((sma_dist or 0) / 4),
        "today": math.tanh((chg_pct or 0) / 2),
        "volume": math.tanh(max((vol_ratio or 1) - 1, 0)) * (1 if (chg_pct or 0) >= 0 else -1),
    }
    total = sum(WEIGHTS[k] * v for k, v in parts.items())
    score = round(50 + 50 * total, 1)
    view = "BULLISH" if score >= 60 else "BEARISH" if score <= 40 else "NEUTRAL"
    return {
        "score": score,
        "view": view,
        "parts": {k: round(v, 3) for k, v in parts.items()},
        "news_sentiment": round(senti, 2),
    }


def scan(broker, held: list[str], trust: dict[str, float]) -> dict:
    from alpaca.data.enums import DataFeed
    from alpaca.data.requests import StockBarsRequest, StockSnapshotRequest
    from alpaca.data.timeframe import TimeFrame, TimeFrameUnit

    now = _now()
    articles = broker.recent_news(now - timedelta(hours=24), max_pages=10)
    by_sym = news_by_symbol(articles, trust)
    mentioned = sorted(by_sym, key=lambda s: -len(by_sym[s]))
    universe = list(dict.fromkeys(WATCHLIST + held + mentioned))[:MAX_SYMBOLS]

    snaps = broker.data.get_stock_snapshot(
        StockSnapshotRequest(symbol_or_symbols=universe, feed=DataFeed.IEX)
    )
    # same floor as the trader (no penny stocks), indexes and holdings always kept
    universe = [
        s
        for s in universe
        if s in snaps
        and snaps[s]
        and snaps[s].latest_trade
        and (float(snaps[s].latest_trade.price) >= MIN_PRICE or s in held)
    ]
    daily = broker.data.get_stock_bars(
        StockBarsRequest(
            symbol_or_symbols=universe,
            timeframe=TimeFrame.Day,
            start=now - timedelta(days=50),
            feed=DataFeed.IEX,
        )
    ).data
    intra = broker.data.get_stock_bars(
        StockBarsRequest(
            symbol_or_symbols=universe,
            timeframe=TimeFrame(5, TimeFrameUnit.Minute),
            start=now - timedelta(days=4),
            feed=DataFeed.IEX,
        )
    ).data

    rows, bars5, bars1d = [], {}, {}
    for s in universe:
        sn = snaps[s]
        px = float(sn.latest_trade.price)
        prev = float(sn.previous_daily_bar.close) if sn.previous_daily_bar else None
        day = sn.daily_bar
        d = daily.get(s, [])
        closes = [float(b.close) for b in d]
        vols = [int(b.volume) for b in d]
        ret5 = (px / closes[-6] - 1) * 100 if len(closes) >= 6 else None
        sma20 = sum(closes[-20:]) / len(closes[-20:]) if closes else None
        sma_dist = (px / sma20 - 1) * 100 if sma20 else None
        avg_vol = sum(vols[-21:-1]) / len(vols[-21:-1]) if len(vols) > 2 else None
        vol_ratio = (int(day.volume) / avg_vol) if day and avg_vol else None
        chg_pct = (px / prev - 1) * 100 if prev else None
        i5 = intra.get(s, [])
        if i5:
            last_day = i5[-1].timestamp.date()
            i5 = [b for b in i5 if b.timestamp.date() == last_day]
        news = sorted(by_sym.get(s, []), key=lambda n: n["at"], reverse=True)
        sc = score_symbol(news, chg_pct, ret5, sma_dist, vol_ratio, now)
        rows.append(
            {
                "symbol": s,
                "name": INDEXES.get(s, ""),
                "price": round(px, 2),
                "prev_close": round(prev, 2) if prev else None,
                "change": round(px - prev, 2) if prev else None,
                "change_pct": round(chg_pct, 2) if chg_pct is not None else None,
                "open": round(float(day.open), 2) if day else None,
                "high": round(float(day.high), 2) if day else None,
                "low": round(float(day.low), 2) if day else None,
                "volume": int(day.volume) if day else None,
                "ret5d": round(ret5, 2) if ret5 is not None else None,
                "sma20_dist": round(sma_dist, 2) if sma_dist is not None else None,
                "vol_ratio": round(vol_ratio, 2) if vol_ratio else None,
                "news_count": len(news),
                "held": s in held,
                "index": s in INDEXES,
                "spark": [round(float(b.close), 2) for b in i5][::2],
                "news": [
                    {k: n[k] for k in ("headline", "url", "source", "at", "raw", "events")} for n in news[:6]
                ],
                **sc,
            }
        )
        bars5[s] = [_bar(b) for b in i5]
        bars1d[s] = [_bar(b) for b in d[-30:]]
    rows.sort(key=lambda r: -r["score"])
    return {
        "as_of": now.isoformat(),
        "weights": WEIGHTS,
        "articles_scanned": len(articles),
        "sources": [
            "Alpaca market data (IEX)",
            "Alpaca news (Benzinga)",
            "Anchorline event scorer + learned source trust",
        ],
        "symbols": rows,
        "bars_5m": bars5,
        "bars_1d": bars1d,
    }
