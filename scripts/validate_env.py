"""Credential validation: reports which variables are set/missing and flags
dangerous values. NEVER prints a value. Run: python scripts/validate_env.py"""

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from integrations.common.env import env, mask  # noqa: E402

template = (ROOT / ".env.example").read_text(encoding="utf-8")
names = re.findall(r"^([A-Z][A-Z0-9_]+)=", template, flags=re.M)
problems = []
if (env("ALPACA_PAPER", "true") or "").lower() != "true":
    problems.append("ALPACA_PAPER is not true - live trading is forbidden")
if "api.alpaca.markets" in (env("ALPACA_BASE_URL", "") or "") and "paper" not in (
    env("ALPACA_BASE_URL", "") or ""
):
    problems.append("ALPACA_BASE_URL points at LIVE trading")
if (env("NOTIFICATIONS_ENABLED", "false") or "").lower() == "true":
    problems.append("NOTIFICATIONS_ENABLED=true (Phase 1 expects false)")
if (env("SCHEDULER_ENABLED", "false") or "").lower() == "true":
    problems.append("SCHEDULER_ENABLED=true (Phase 1 expects false)")
if env("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY"):
    problems.append("Service-role key exposed via NEXT_PUBLIC_ variable!")
if "example.com" in (env("SEC_EDGAR_USER_AGENT", "") or ""):
    problems.append("SEC_EDGAR_USER_AGENT still has the example email")

print(f"{'VARIABLE':<34} STATUS")
for n in names:
    print(f"{n:<34} {mask(env(n))}")
print("\nProblems:" if problems else "\nNo safety problems found.")
for p in problems:
    print("  !", p)
sys.exit(1 if problems else 0)
