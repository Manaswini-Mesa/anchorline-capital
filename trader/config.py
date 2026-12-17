"""Pilot rules. Hard caps come from the committee brief; email changes may only tighten them."""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass, field
from pathlib import Path

STATE = Path(__file__).resolve().parents[1] / "state"
REPORT_TO = "squad_1@pg27.mesaschool.co"
PILOT_START = "2026-12-14"
PILOT_END = "2026-12-18"  # flatten all positions near the close of this day
STARTING_CAPITAL = 100_000.0

# Committee hard limits (cannot be loosened by email or config).
HARD_MAX_POSITION_PCT = 10.0
HARD_MAX_HOLD_DAYS = 3


@dataclass
class Rules:
    max_position_pct: float = 10.0  # no stock above this share of equity
    target_position_pct: float = 8.5  # size of a new position (buffer under the cap)
    max_hold_days: int = 3  # trading days, entry day counts as day 1
    min_cash_pct: float = 5.0  # never let cash fall below this share of equity
    # Soft settings, tuned 17 Dec on a replay of 8 trading days of Alpaca news (4-15 Dec):
    # score >= 2.5 gave ~3 qualifying stocks/day with a positive average 3-day result, while
    # 2.0 let in ~47/day (mostly lone analyst upgrades) averaging -1.1%. Wider stop/target won.
    max_new_trades_per_day: int = 5
    max_new_trades_per_cycle: int = 2
    min_signal_score: float = 2.5
    max_news_age_minutes: int = 180  # catches pre-market news from 6:30 ET at the open
    min_price: float = 5.0
    stop_loss_pct: float = -5.0
    take_profit_pct: float = 6.0
    blocked_symbols: list[str] = field(default_factory=list)
    paused: bool = False

    def clamp(self) -> Rules:
        self.max_position_pct = min(max(self.max_position_pct, 0.5), HARD_MAX_POSITION_PCT)
        self.target_position_pct = min(self.target_position_pct, self.max_position_pct * 0.9)
        self.max_hold_days = min(max(int(self.max_hold_days), 1), HARD_MAX_HOLD_DAYS)
        self.min_cash_pct = min(max(self.min_cash_pct, 5.0), 95.0)
        self.blocked_symbols = sorted({s.upper() for s in self.blocked_symbols})
        return self


def load_json(name: str, default):
    p = STATE / name
    if not p.exists():
        return default
    return json.loads(p.read_text(encoding="utf-8"))


def save_json(name: str, data, compact: bool = False) -> None:
    p = STATE / name
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    text = (
        json.dumps(data, separators=(",", ":"), default=str)
        if compact
        else json.dumps(data, indent=2, default=str)
    )
    tmp.write_text(text + "\n", encoding="utf-8")
    tmp.replace(p)


def load_rules() -> Rules:
    known = Rules.__dataclass_fields__
    data = {k: v for k, v in load_json("rules.json", {}).items() if k in known}
    return Rules(**data).clamp()


def save_rules(r: Rules) -> None:
    save_json("rules.json", asdict(r.clamp()))
