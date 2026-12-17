"""Anchorline autonomous PAPER-trading cycle.

python -m trader.engine cycle    # every ~10 min: inbox, reconcile, exits, news entries, snapshot
python -m trader.engine report   # before the US open: email the daily report to Karthik
"""

from __future__ import annotations

import os

# numpy/pandas (via exchange_calendars) must not reserve a buffer per CPU thread on a busy PC
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import hashlib
import os
import sys
import time
from dataclasses import asdict
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from trader import inbox
from trader.config import PILOT_END, STARTING_CAPITAL, load_json, load_rules, save_json, save_rules
from trader.risk import Portfolio, check_entry, exit_reason, hold_limit_reached
from trader.signals import TRUST_DEFAULT, explain, score_article, score_text

ET = ZoneInfo("America/New_York")
US_EXCHANGES = {"NYSE", "NASDAQ", "AMEX", "ARCA", "BATS", "NYSEARCA"}
WATCHLIST = ["SPY", "QQQ", "DIA", "IWM", "AAPL", "MSFT", "NVDA", "AMZN", "GOOGL", "META", "TSLA", "JPM"]


def now() -> datetime:
    return datetime.now(timezone.utc)


# ---------------------------------------------------------------- broker (paper only)
class PaperBroker:
    def __init__(self) -> None:
        key, secret = os.getenv("ALPACA_API_KEY_ID"), os.getenv("ALPACA_API_SECRET_KEY")
        if not key or not secret:
            raise SystemExit("Alpaca paper keys missing")
        if os.getenv("ALPACA_PAPER", "true").lower() != "true" or "paper-api" not in os.getenv(
            "ALPACA_BASE_URL", "https://paper-api.alpaca.markets"
        ):
            raise SystemExit("Refusing to start: paper mode not configured")
        from alpaca.data.historical import StockHistoricalDataClient
        from alpaca.data.historical.news import NewsClient
        from alpaca.trading.client import TradingClient

        self.trading = TradingClient(key, secret, paper=True)
        self.data = StockHistoricalDataClient(key, secret)
        self.news = NewsClient(key, secret)
        acct = self.trading.get_account()
        # Alpaca paper account numbers start with "PA"; refuse anything else.
        self.paper_verified = str(acct.account_number).startswith("PA")
        if not self.paper_verified:
            raise SystemExit("Refusing to trade: account is not an Alpaca paper account")

    def account(self):
        return self.trading.get_account()

    def clock(self):
        return self.trading.get_clock()

    def positions(self) -> dict:
        return {p.symbol: p for p in self.trading.get_all_positions()}

    def open_orders(self) -> list:
        from alpaca.trading.enums import QueryOrderStatus
        from alpaca.trading.requests import GetOrdersRequest

        return self.trading.get_orders(GetOrdersRequest(status=QueryOrderStatus.OPEN, limit=200))

    def order(self, order_id: str):
        return self.trading.get_order_by_id(order_id)

    def tradable(self, symbol: str) -> bool:
        try:
            a = self.trading.get_asset(symbol)
        except Exception:  # noqa: BLE001
            return False
        ex = str(getattr(a.exchange, "value", a.exchange)).upper()
        return (
            bool(a.tradable) and str(getattr(a.status, "value", a.status)) == "active" and ex in US_EXCHANGES
        )

    def prices(self, symbols: list[str]) -> dict[str, float]:
        if not symbols:
            return {}
        from alpaca.data.enums import DataFeed
        from alpaca.data.requests import StockLatestTradeRequest

        res = self.data.get_stock_latest_trade(
            StockLatestTradeRequest(symbol_or_symbols=symbols, feed=DataFeed.IEX)
        )
        return {s: float(t.price) for s, t in res.items()}

    def recent_news(self, since: datetime, max_pages: int = 5) -> list[dict]:
        from alpaca.data.requests import NewsRequest

        # alpaca-py pages internally up to `limit`, so ask for the whole amount at once.
        out, token = [], None
        for _ in range(1):
            res = self.news.get_news(NewsRequest(start=since, limit=50 * max_pages, page_token=token))
            items = res.data.get("news", [])
            out += [n.model_dump() for n in items]
            token = getattr(res, "next_page_token", None)
            if not token:
                break
        return out

    def tape(self, symbols: list[str]) -> list[dict]:
        """Latest price and day change for the dashboard ticker (IEX feed, free)."""
        from alpaca.data.enums import DataFeed
        from alpaca.data.requests import StockSnapshotRequest

        snaps = self.data.get_stock_snapshot(
            StockSnapshotRequest(symbol_or_symbols=symbols, feed=DataFeed.IEX)
        )
        out = []
        for s in symbols:
            sn = snaps.get(s)
            if not sn or not sn.latest_trade:
                continue
            px = float(sn.latest_trade.price)
            prev = float(sn.previous_daily_bar.close) if sn.previous_daily_bar else None
            out.append(
                {
                    "symbol": s,
                    "price": round(px, 2),
                    "change_pct": round((px / prev - 1) * 100, 2) if prev else None,
                }
            )
        return out

    def intraday(self, symbol: str) -> list[dict]:
        """5-minute bars for the most recent session (for the market chart)."""
        from alpaca.data.enums import DataFeed
        from alpaca.data.requests import StockBarsRequest
        from alpaca.data.timeframe import TimeFrame, TimeFrameUnit

        bars = self.data.get_stock_bars(
            StockBarsRequest(
                symbol_or_symbols=symbol,
                timeframe=TimeFrame(5, TimeFrameUnit.Minute),
                start=now() - timedelta(days=5),
                feed=DataFeed.IEX,
            )
        ).data.get(symbol, [])
        if not bars:
            return []
        last_day = bars[-1].timestamp.astimezone(ET).date()
        return [
            {"t": b.timestamp.isoformat(), "c": round(float(b.close), 2), "v": int(b.volume)}
            for b in bars
            if b.timestamp.astimezone(ET).date() == last_day
        ]

    def buy(self, symbol: str, qty: int, client_id: str):
        from alpaca.trading.enums import OrderSide, TimeInForce
        from alpaca.trading.requests import MarketOrderRequest

        return self.trading.submit_order(
            MarketOrderRequest(
                symbol=symbol,
                qty=qty,
                side=OrderSide.BUY,
                time_in_force=TimeInForce.DAY,
                client_order_id=client_id,
            )
        )

    def sell(self, symbol: str, qty: float, client_id: str):
        from alpaca.trading.enums import OrderSide, TimeInForce
        from alpaca.trading.requests import MarketOrderRequest

        return self.trading.submit_order(
            MarketOrderRequest(
                symbol=symbol,
                qty=qty,
                side=OrderSide.SELL,
                time_in_force=TimeInForce.DAY,
                client_order_id=client_id,
            )
        )


# ---------------------------------------------------------------- helpers
def trading_days_held(opened_at: str, today_et: datetime) -> int:
    import exchange_calendars as xcals

    cal = xcals.get_calendar("XNYS")
    start = datetime.fromisoformat(opened_at).astimezone(ET).date()
    sessions = cal.sessions_in_range(str(start), str(today_et.date()))
    return max(1, len(sessions))


def cid(*parts: str) -> str:
    return "al-" + hashlib.sha256("|".join(parts).encode()).hexdigest()[:20]


def update_trust(trust: dict, source: str, ret_frac: float) -> float:
    """Learning: a source whose trades lose counts for less next time (bounded 0.3-1.5)."""
    old = trust.get(source, TRUST_DEFAULT)
    new = round(min(1.5, max(0.3, old * (1 + 2 * ret_frac))), 4)
    trust[source] = new
    return new


# ---------------------------------------------------------------- the cycle
def cycle() -> None:
    t0 = time.time()
    rules = load_rules()
    trades: list[dict] = load_json("trades.json", [])
    decisions: list[dict] = load_json("decisions.json", [])
    trust: dict = load_json("source_trust.json", {})
    seen: list[str] = load_json("seen_news.json", [])
    run = {"started_at": now().isoformat(), "kind": "cycle", "notes": []}

    # 1. Email instructions (tighten-only) before any trading decision.
    try:
        mail = inbox.process_inbox(rules)
        changes = [e for e in mail if e.get("applied")]
        if changes:
            save_rules(rules)
            log = load_json("rule_changes.json", [])
            save_json("rule_changes.json", log + changes)
        run["emails_read"] = len(mail)
    except Exception as e:  # noqa: BLE001
        run["notes"].append(f"inbox error: {type(e).__name__}")
    control = load_json("control.json", {"kill_switch": False})
    rules = load_rules()

    b = PaperBroker()
    clock = b.clock()
    now_et = now().astimezone(ET)
    minutes_to_close = (clock.next_close - now()).total_seconds() / 60 if clock.is_open else 1e9
    final_day = now_et.date().isoformat() == PILOT_END and minutes_to_close <= 20

    # 2. Reconcile pending orders with the broker before doing anything new.
    for t in trades:
        if t["status"] in ("pending_entry", "pending_exit"):
            oid = t["entry_order_id"] if t["status"] == "pending_entry" else t["exit_order_id"]
            o = b.order(oid)
            st = str(getattr(o.status, "value", o.status))
            filled = float(o.filled_qty or 0)
            if t["status"] == "pending_entry":
                if st == "filled" or (st in ("canceled", "expired", "done_for_day") and filled > 0):
                    t.update(
                        status="open",
                        qty=filled,
                        entry_price=float(o.filled_avg_price),
                        opened_at=str(o.filled_at),
                    )
                elif st in ("canceled", "expired", "rejected"):
                    t.update(status="entry_failed", note=f"order {st}")
            else:
                if st == "filled":
                    px = float(o.filled_avg_price)
                    ret = px / t["entry_price"] - 1
                    t.update(
                        status="closed",
                        exit_price=px,
                        closed_at=str(o.filled_at),
                        pnl=round((px - t["entry_price"]) * t["qty"], 2),
                        pnl_pct=round(ret * 100, 3),
                    )
                    t["trust_after"] = update_trust(trust, t["news"]["source"], ret)
                elif st in ("canceled", "expired", "rejected"):
                    t.update(status="open", note=f"exit order {st}; will retry")

    acct = b.account()
    equity, cash = float(acct.equity), float(acct.cash)
    positions = b.positions()
    open_orders = b.open_orders()
    pending = {o.symbol for o in open_orders}
    today = now_et.date().isoformat()
    opened_today = [
        t for t in trades if t.get("decided_at", "")[:10] == today and t["status"] != "entry_failed"
    ]

    # 3. Exits (always allowed, even when paused; kill switch closes everything).
    if clock.is_open:
        neg_news: set[str] = set()
        held_syms = {t["symbol"] for t in trades if t["status"] == "open"}
        if held_syms:
            for a in b.recent_news(now() - timedelta(minutes=30)):
                raw, _ = score_text(f"{a.get('headline', '')}. {a.get('summary', '')}")
                if raw <= -2:
                    neg_news |= held_syms & set(a.get("symbols", []))
        for t in trades:
            if t["status"] != "open" or t["symbol"] in pending:
                continue
            p = positions.get(t["symbol"])
            if p is None:
                t.update(status="closed_external", note="position not found at broker")
                continue
            pnl_pct = float(p.unrealized_plpc) * 100
            weight = float(p.market_value) / equity * 100
            held = trading_days_held(t["opened_at"], now_et)
            why = (
                "KILL_SWITCH"
                if control.get("kill_switch")
                else exit_reason(
                    pnl_pct,
                    hold_limit_reached(held, minutes_to_close, rules),
                    weight,
                    rules,
                    negative_news=t["symbol"] in neg_news,
                    final_day_close=final_day,
                )
            )
            if why:
                o = b.sell(t["symbol"], float(p.qty), cid(t["id"], "exit", why))
                t.update(
                    status="pending_exit",
                    exit_order_id=str(o.id),
                    exit_reason=why,
                    exit_decided_at=now().isoformat(),
                )
                decisions.append(
                    {
                        "at": now().isoformat(),
                        "symbol": t["symbol"],
                        "type": "EXIT",
                        "status": "APPROVED",
                        "reasons": [why],
                    }
                )

    # 4. Entries from fresh news.
    scanned = signals = 0
    if clock.is_open and not control.get("kill_switch") and not final_day:
        pf = Portfolio(
            equity=equity,
            cash=cash,
            positions={s: float(p.market_value) for s, p in positions.items()},
            pending_symbols=pending,
            traded_today={t["symbol"] for t in opened_today},
            entries_today=len(opened_today),
        )
        news = [
            a
            for a in b.recent_news(now() - timedelta(minutes=rules.max_news_age_minutes))
            if str(a["id"]) not in seen
        ]
        scanned = len(news)
        cands = [s for a in news for s in score_article(a, trust)]
        cands = sorted((s for s in cands if s.score > 0), key=lambda s: -s.score)
        signals = len(cands)
        px = b.prices(sorted({s.symbol for s in cands[:25]}))
        entered = 0
        for s in cands[:25]:
            age = (now() - datetime.fromisoformat(s.published_at)).total_seconds() / 60
            d = check_entry(
                s.symbol,
                px.get(s.symbol),
                s.score,
                age,
                rules,
                pf,
                paper_verified=b.paper_verified,
                market_open=True,
                tradable=b.tradable(s.symbol),
                entries_this_cycle=entered,
            )
            rec = {
                "at": now().isoformat(),
                "symbol": s.symbol,
                "type": "ENTRY",
                "status": d.status,
                "reasons": d.reasons,
                "score": s.score,
                "headline": s.headline,
                "url": s.url,
            }
            decisions.append(rec)
            if not d.approved:
                continue
            tid = cid(s.symbol, s.article_id)
            o = b.buy(s.symbol, d.qty, tid)
            trades.append(
                {
                    "id": tid,
                    "symbol": s.symbol,
                    "qty": d.qty,
                    "status": "pending_entry",
                    "entry_order_id": str(o.id),
                    "decided_at": now_et.isoformat(),
                    "price_at_decision": px.get(s.symbol),
                    "reason": explain(s),
                    "news": asdict(s),
                    "rules_version": asdict(rules),
                }
            )
            pf.cash -= d.qty * px[s.symbol]
            pf.positions[s.symbol] = d.qty * px[s.symbol]
            pf.traded_today.add(s.symbol)
            pf.entries_today += 1
            entered += 1
        seen = (seen + [str(a["id"]) for a in news])[-3000:]
    elif not clock.is_open:
        run["notes"].append("market closed")

    # 5. Snapshot for the dashboard (no secrets; public data only).
    positions = b.positions()
    acct = b.account()
    snap = {
        "as_of": now().isoformat(),
        "market_open": bool(clock.is_open),
        "next_open": str(clock.next_open),
        "next_close": str(clock.next_close),
        "equity": float(acct.equity),
        "cash": float(acct.cash),
        "starting_capital": STARTING_CAPITAL,
        "positions": [
            {
                "symbol": s,
                "qty": float(p.qty),
                "avg_entry": float(p.avg_entry_price),
                "price": float(p.current_price),
                "market_value": float(p.market_value),
                "unrealized_pl": float(p.unrealized_pl),
                "unrealized_pct": round(float(p.unrealized_plpc) * 100, 3),
                "weight_pct": round(float(p.market_value) / float(acct.equity) * 100, 2),
            }
            for s, p in positions.items()
        ],
        "rules": asdict(rules),
        "kill_switch": bool(control.get("kill_switch")),
    }
    # Market context for the dashboard (never used for trading decisions; failures are harmless).
    try:
        recent = [d["symbol"] for d in decisions[-40:] if d.get("type") == "ENTRY"]
        watch = list(dict.fromkeys(WATCHLIST + list(positions) + recent[::-1]))[:30]
        snap["tape"] = b.tape(watch)
        snap["spy"] = b.intraday("SPY")
    except Exception as e:  # noqa: BLE001
        run["notes"].append(f"market data error: {type(e).__name__}")
    try:
        from trader import market

        save_json("market.json", market.scan(b, list(positions), trust), compact=True)
    except Exception as e:  # noqa: BLE001
        run["notes"].append(f"market scan error: {type(e).__name__}: {str(e)[:120]}")
    hist = load_json("equity_history.json", [])
    hist.append({"t": snap["as_of"], "equity": snap["equity"], "cash": snap["cash"]})
    run.update(
        finished_at=now().isoformat(),
        seconds=round(time.time() - t0, 1),
        news_scanned=scanned,
        signals=signals,
    )
    save_json("portfolio.json", snap)
    save_json("equity_history.json", hist[-5000:])
    save_json("trades.json", trades)
    save_json("decisions.json", decisions[-3000:])
    save_json("source_trust.json", trust)
    save_json("seen_news.json", seen)
    save_json("runs.json", (load_json("runs.json", []) + [run])[-3000:])
    print(
        f"cycle ok: open={clock.is_open} scanned={scanned} signals={signals} trades={len(trades)} {run['seconds']}s"
    )


# ---------------------------------------------------------------- daily report
def report() -> None:
    from trader.report import build_report

    day = now().astimezone(ET).date().isoformat()
    if load_json(f"reports/{day}.json", {}).get("email_status") == "SENT":
        print(f"report {day}: already sent")
        return
    subject, text, html = build_report()
    status = inbox.send(subject, text, html)
    save_json(
        f"reports/{day}.json",
        {"subject": subject, "text": text, "email_status": status, "at": now().isoformat()},
    )
    print(f"report {day}: email {status}")


if __name__ == "__main__":
    try:  # local runs read .env; GitHub Actions passes secrets as env vars
        from dotenv import load_dotenv

        load_dotenv()
    except ImportError:
        pass
    {"cycle": cycle, "report": report}[sys.argv[1] if len(sys.argv) > 1 else "cycle"]()
