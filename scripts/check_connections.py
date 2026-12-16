"""Check every integration. Prints status only - never credential values.
Run from the project root:  python scripts/check_connections.py [--json]"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from integrations import catalog  # noqa: E402
from integrations.alpaca import connector as alpaca  # noqa: E402
from integrations.bls import connector as bls  # noqa: E402
from integrations.finra import connector as finra  # noqa: E402
from integrations.fred import connector as fred  # noqa: E402
from integrations.notifications import channels  # noqa: E402
from integrations.sec_edgar import connector as sec  # noqa: E402
from integrations.supabase import connector as supa  # noqa: E402

CHECKS = [
    sec.check,
    fred.check,
    bls.check,
    finra.check,
    alpaca.check,
    alpaca.check_market_data,
    supa.api_check,
    supa.storage_check,
    supa.db_check,
] + [c.check for c in catalog.ALL]


def main() -> int:
    from integrations.common.result import CheckResult

    as_json = "--json" in sys.argv
    if not as_json:
        print("Anchorline Capital - integration status\n" + "-" * 64, flush=True)
    results = []
    for fn in CHECKS + [lambda: channels.check()]:
        try:
            out = fn()
        except Exception as e:  # noqa: BLE001
            out = CheckResult(getattr(fn, "__qualname__", "check"), "failed", type(e).__name__)
        for r in out if isinstance(out, list) else [out]:
            results.append(r)
            if not as_json:
                print(r.line(), flush=True)
    if as_json:
        print(json.dumps([r.__dict__ for r in results], indent=2))
    else:
        statuses = ("ok", "waiting_for_credentials", "failed", "skipped")
        counts = {s: sum(r.status == s for r in results) for s in statuses}
        print("-" * 64 + f"\n{counts}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
