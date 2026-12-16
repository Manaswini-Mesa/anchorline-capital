"""Deterministic, explainable news scoring. No LLM: every point of a score maps to a named
event pattern found in the headline/summary, weighted by how far we trust the source."""

from __future__ import annotations

import re
from dataclasses import dataclass, field

# (event name, regex, points). Positive = reason to buy; negative = reason to avoid/exit.
EVENTS: list[tuple[str, str, float]] = [
    (
        "guidance_raise",
        r"\b(raises?|raised|lifts?|boosts?|hikes?) (its |full[- ]year |annual |fy\d* )?(guidance|outlook|forecast)",
        3.0,
    ),
    (
        "earnings_beat",
        r"\b(beats?|tops?|exceeds?|surpass(es)?)\b.{0,40}\b(estimates?|expectations|consensus|views?)",
        2.5,
    ),
    (
        "acquisition_target",
        r"\b(to be acquired|agrees? to be (acquired|bought)|takeover offer for|buyout offer)",
        3.0,
    ),
    (
        "regulatory_approval",
        r"\b(fda (approval|approves|clears)|receives? (fda|ema) approval|wins? approval)",
        2.5,
    ),
    (
        "analyst_upgrade",
        r"\b(upgrades?|upgraded|initiates? .{0,30}\b(buy|outperform|overweight)|raises? price target)",
        2.0,
    ),
    ("record_results", r"\brecord (quarterly |annual )?(revenue|sales|profit|earnings)", 2.0),
    ("buyback", r"\b(share (buyback|repurchase)|buyback program|repurchase program)", 1.5),
    ("dividend_raise", r"\b(raises?|increases?|hikes?) (quarterly )?dividend", 1.5),
    ("major_contract", r"\b(wins?|awarded|secures?|lands?) .{0,40}\b(contract|deal|order)\b", 1.5),
    (
        "guidance_cut",
        r"\b(cuts?|lowers?|slashes?|reduces?|withdraws?) (its |full[- ]year |annual )?(guidance|outlook|forecast)",
        -3.0,
    ),
    (
        "earnings_miss",
        r"\b(miss(es)?|falls? short of|below)\b.{0,40}\b(estimates?|expectations|consensus)",
        -2.5,
    ),
    ("analyst_downgrade", r"\b(downgrades?|downgraded|cuts? price target|lowers? price target)", -2.0),
    (
        "legal_regulatory",
        r"\b(investigation|subpoena|lawsuit|sued|probe|sec charges|class action|fraud)\b",
        -2.0,
    ),
    (
        "dilution",
        r"\b(public offering|stock offering|share offering|priced .{0,20}offering|dilution)\b",
        -2.0,
    ),
    ("executive_exit", r"\b(ceo|cfo|chief executive)\b.{0,30}\b(resigns?|steps? down|departs?|ousted)", -1.5),
    ("distress", r"\b(bankruptcy|chapter 11|going concern|default(s|ed)?|delist)", -3.0),
    ("recall_safety", r"\b(recall|halts? (production|shipments)|safety warning)\b", -1.5),
]
_COMPILED = [(n, re.compile(p, re.I), w) for n, p, w in EVENTS]
TRUST_DEFAULT = 1.0


@dataclass
class Signal:
    symbol: str
    score: float
    raw_score: float
    events: list[str]
    source: str
    trust: float
    headline: str
    url: str
    published_at: str
    article_id: str
    reasons: list[str] = field(default_factory=list)


def score_text(text: str) -> tuple[float, list[str]]:
    total, found = 0.0, []
    for name, rx, w in _COMPILED:
        if rx.search(text):
            total += w
            found.append(name)
    return total, found


def score_article(article: dict, trust: dict[str, float]) -> list[Signal]:
    """One signal per company the article is clearly about (<= 2 tagged symbols)."""
    symbols = [s for s in article.get("symbols", []) if s and s.isalpha() and len(s) <= 5]
    if not symbols or len(symbols) > 2:
        return []
    text = f"{article.get('headline', '')}. {article.get('summary', '')}"
    raw, events = score_text(text)
    if not events:
        return []
    src = (article.get("source") or "unknown").lower()
    t = trust.get(src, TRUST_DEFAULT)
    out = []
    for sym in symbols:
        out.append(
            Signal(
                symbol=sym.upper(),
                score=round(raw * t, 3),
                raw_score=raw,
                events=events,
                source=src,
                trust=t,
                headline=article.get("headline", ""),
                url=article.get("url", ""),
                published_at=str(article.get("created_at", "")),
                article_id=str(article.get("id", "")),
            )
        )
    return out


def explain(sig: Signal) -> str:
    ev = ", ".join(e.replace("_", " ") for e in sig.events)
    return (
        f"News event ({ev}) in '{sig.headline}' from {sig.source} "
        f"(score {sig.raw_score:+.1f} x source trust {sig.trust:.2f} = {sig.score:+.2f})."
    )
