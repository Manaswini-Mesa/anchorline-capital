"""Always-on live runner: trades in (near) real time and keeps the public dashboard current.

    python -m trader.runner            # loop forever (Ctrl+C to stop)
    python -m trader.runner --once     # one pass, for testing
    python -m trader.runner fresh      # exit 0 if a cycle ran in the last 15 min (used by the cloud backup)

Market open : a full cycle (inbox, reconcile, exits, news entries, snapshot) every 2 minutes.
Market shut : a cycle every 30 minutes (reads Karthik's email, refreshes the snapshot).
Each weekday: the daily report once, before the 9:30 ET open (from 9:00 ET), or later if missed.
After every pass the public journal in state/ is committed and pushed so Vercel shows it live.
The GitHub Actions worker is the backup: it only acts when this runner has gone quiet.
"""

from __future__ import annotations

import os

# numpy/pandas (via exchange_calendars) must not reserve a buffer per CPU thread on a busy PC
os.environ.setdefault("OPENBLAS_NUM_THREADS", "1")

import shutil
import subprocess
import sys
import time
import traceback
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from trader.config import STATE, load_json

ROOT = Path(__file__).resolve().parents[1]
LOG = ROOT / "logs" / "runner.log"
ET = ZoneInfo("America/New_York")
OPEN_INTERVAL = 120
CLOSED_INTERVAL = 1800
FRESH_MINUTES = 15


def log(msg: str) -> None:
    line = f"{datetime.now(timezone.utc):%Y-%m-%d %H:%M:%S}Z {msg}"
    print(line, flush=True)
    LOG.parent.mkdir(exist_ok=True)
    with LOG.open("a", encoding="utf-8") as f:
        f.write(line + "\n")


def git(*args: str) -> subprocess.CompletedProcess:
    # fixed git binary and argument lists written in this file; no user input reaches it
    exe = shutil.which("git") or "git"
    return subprocess.run([exe, *args], cwd=ROOT, capture_output=True, text=True, timeout=120)  # noqa: S603


def sync_pull() -> None:
    r = git("pull", "--rebase", "--autostash", "-q", "-X", "theirs")
    if r.returncode:
        log(f"git pull failed: {r.stderr.strip()[:200]}")
        git("rebase", "--abort")


def publish(label: str) -> None:
    git("add", "state")
    if git("diff", "--cached", "--quiet").returncode == 0:
        return
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%MZ")
    c = git("commit", "-q", "-m", f"journal: {label} {stamp} [skip ci]")
    if c.returncode:
        log(f"git commit failed: {(c.stdout + c.stderr).strip()[:300]}")
        return
    for _ in range(3):
        if git("push", "-q").returncode == 0:
            return
        sync_pull()
    log("git push failed 3 times; will retry next pass")


def last_cycle_age_minutes() -> float:
    runs = [r for r in load_json("runs.json", []) if r.get("kind", "cycle") == "cycle"]
    if not runs:
        return float("inf")
    t = datetime.fromisoformat(runs[-1]["started_at"].replace("Z", "+00:00"))
    return (datetime.now(timezone.utc) - t).total_seconds() / 60


def report_due(now_et: datetime) -> bool:
    if now_et.weekday() >= 5 or now_et.hour < 9:
        return False
    rep = load_json(f"reports/{now_et.date().isoformat()}.json", {})
    if not rep:
        return True
    from trader import inbox

    return rep.get("email_status") != "SENT" and inbox.configured()


def one_pass() -> int:
    """Run what is due now; return seconds to sleep."""
    from trader import engine

    sync_pull()
    now_et = datetime.now(ET)
    if report_due(now_et):
        try:
            engine.report()
            publish("report")
        except Exception:  # noqa: BLE001
            log("report failed:\n" + traceback.format_exc()[-800:])
    try:
        engine.cycle()
    except SystemExit as e:  # broker refused (missing keys / not paper): stop loudly
        log(f"engine refused to run: {e}")
        raise
    except Exception:  # noqa: BLE001
        log("cycle failed:\n" + traceback.format_exc()[-1200:])
        return 60
    publish("cycle")
    snap = load_json("portfolio.json", {})
    if snap.get("market_open"):
        return OPEN_INTERVAL
    try:
        nxt = datetime.fromisoformat(str(snap["next_open"]).replace("Z", "+00:00"))
        until = (nxt - datetime.now(timezone.utc)).total_seconds()
        # wake right at the open, and before 9:00 ET for the report
        report_at = now_et.replace(hour=9, minute=1, second=0, microsecond=0)
        if report_at < now_et:
            report_at += timedelta(days=1)
        until = min(until + 5, (report_at - now_et).total_seconds())
        return int(max(60, min(CLOSED_INTERVAL, until)))
    except (KeyError, ValueError):
        return CLOSED_INTERVAL


def nap(seconds: float) -> None:
    """Sleep in short steps against the wall clock, so a PC sleep/wake never stalls the runner."""
    deadline = time.time() + seconds
    while (left := deadline - time.time()) > 0:
        time.sleep(min(30.0, left))


def main() -> None:
    try:
        from dotenv import load_dotenv

        load_dotenv(ROOT / ".env")
    except ImportError:
        pass
    args = sys.argv[1:]
    if args[:1] == ["fresh"]:
        sys.exit(0 if last_cycle_age_minutes() < FRESH_MINUTES else 1)
    log(f"runner started (state: {STATE})")
    while True:
        wait = one_pass()
        if "--once" in args:
            return
        log(f"next pass in {wait}s")
        nap(wait)


if __name__ == "__main__":
    main()
