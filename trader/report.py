"""Daily pre-open report for Karthik: what was bought/sold and why, what happened to earlier
trades, and, on a quiet day, why nothing was done."""

from __future__ import annotations

import html as h
from collections import Counter
from datetime import datetime, timedelta, timezone

from trader.config import STARTING_CAPITAL, load_json

DASHBOARD = "https://anchorline-capital-alpha.vercel.app"


def build_report() -> tuple[str, str, str]:
    now = datetime.now(timezone.utc)
    since = now - timedelta(hours=24)
    trades = load_json("trades.json", [])
    decisions = load_json("decisions.json", [])
    snap = load_json("portfolio.json", {})
    changes = load_json("rule_changes.json", [])
    inbox_log = load_json("inbox_log.json", [])

    def recent(ts: str | None) -> bool:
        return bool(ts) and datetime.fromisoformat(ts.replace("Z", "+00:00")) >= since

    bought = [t for t in trades if recent(t.get("decided_at")) and t["status"] != "entry_failed"]
    sold = [t for t in trades if t["status"] == "closed" and recent(t.get("closed_at"))]
    open_ = [t for t in trades if t["status"] in ("open", "pending_exit")]
    closed_all = [t for t in trades if t["status"] == "closed"]
    rejected = Counter(
        r for d in decisions if d["status"] == "REJECTED" and recent(d["at"]) for r in d["reasons"]
    )
    equity = snap.get("equity", STARTING_CAPITAL)
    ret = (equity / STARTING_CAPITAL - 1) * 100
    wins = sum(1 for t in closed_all if t.get("pnl", 0) > 0)

    L = [f"Anchorline Capital - daily pilot report ({now.date().isoformat()})", ""]
    L.append(
        f"Portfolio: ${equity:,.2f} ({ret:+.2f}% since $100,000 start). Cash ${snap.get('cash', 0):,.2f}."
    )
    L.append(f"Completed trades so far: {len(closed_all)} ({wins} winners). Open positions: {len(open_)}.")
    L.append("")
    L.append("BOUGHT (last 24h):" if bought else "BOUGHT (last 24h): nothing.")
    for t in bought:
        L.append(f"- {t['symbol']} x{t['qty']}: {t['reason']}\n  News: {t['news']['url']}")
    L.append("")
    L.append("SOLD / CLOSED (last 24h):" if sold else "SOLD / CLOSED (last 24h): nothing.")
    for t in sold:
        L.append(
            f"- {t['symbol']}: {t['exit_reason']}, P&L ${t['pnl']:,.2f} ({t['pnl_pct']:+.2f}%). Bought because: {t['reason']}"
        )
    L.append("")
    if open_:
        L.append("STILL OPEN:")
        pos = {p["symbol"]: p for p in snap.get("positions", [])}
        for t in open_:
            p = pos.get(t["symbol"], {})
            L.append(
                f"- {t['symbol']} x{t['qty']} entry ${t.get('entry_price', 0):,.2f}, now {p.get('unrealized_pct', 0):+.2f}% ({p.get('weight_pct', 0):.1f}% of portfolio)"
            )
        L.append("")
    if not bought and not sold:
        why = (
            ", ".join(f"{k.lower().replace('_', ' ')} ({v})" for k, v in rejected.most_common(4))
            or "no qualifying news events"
        )
        L.append(
            f"QUIET DAY: no trade was made. Main reasons: {why}. A trade without a good reason is worse than no trade."
        )
        L.append("")
    if changes:
        L.append("RULE CHANGES FOLLOWED (from your emails):")
        for c in changes[-5:]:
            L.append(f"- {c['received_at'][:16]}: {'; '.join(c.get('applied', []))}")
        L.append("")
    flagged = [e for e in inbox_log if recent(e.get("received_at")) and e.get("flagged")]
    if flagged:
        L.append("EMAILS NEEDING A HUMAN LOOK:")
        for e in flagged:
            L.append(f"- from {e['from']}: '{e['subject']}' -> {'; '.join(e['flagged'])}")
        L.append("")
    L.append(
        "Running cost today: $0.00 (GitHub Actions on a public repo, Alpaca paper, Vercel Hobby, no paid AI calls)."
    )
    L.append(f"Full dashboard: {DASHBOARD}")
    L.append("Paper trading only. Learning exercise, not investment advice.")
    text = "\n".join(L)
    subject = f"Anchorline daily report {now.date().isoformat()}: {len(bought)} bought, {len(sold)} sold, {ret:+.2f}%"
    html = (
        "<pre style='font-family:Segoe UI,Arial,sans-serif;font-size:14px;white-space:pre-wrap'>"
        + h.escape(text)
        + "</pre>"
    )
    return subject, text, html
