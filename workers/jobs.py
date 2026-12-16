"""Job infrastructure: registry, duplicate-run prevention (file locks), heartbeats,
retries with backoff, a failed-job queue, and run history for missed-run recovery."""

from __future__ import annotations

import json
import os
import time
import traceback
from collections.abc import Callable
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path

from tenacity import RetryError, retry, stop_after_attempt, wait_exponential

ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / "data" / "reports" / "jobs"


@dataclass
class JobSpec:
    name: str
    func: Callable[[], dict | None]
    description: str
    schedule: dict  # APScheduler trigger kwargs, e.g. {"trigger": "cron", "hour": 18, "minute": 15}
    trading_days_only: bool = True
    max_attempts: int = 3
    enabled: bool = False  # Phase 1: every job disabled
    tags: list[str] = field(default_factory=list)


REGISTRY: dict[str, JobSpec] = {}


def register(spec: JobSpec) -> JobSpec:
    if "trading" in spec.tags or "orders" in spec.tags:
        raise ValueError("Automated trading/order jobs are prohibited in Phase 1")
    REGISTRY[spec.name] = spec
    return spec


class JobLock:
    """Exclusive lock file; prevents two copies of the same job running at once."""

    def __init__(self, name: str, stale_after_s: int = 6 * 3600):
        STATE.mkdir(parents=True, exist_ok=True)
        self.path = STATE / f"{name}.lock"
        self.stale = stale_after_s

    def __enter__(self):
        if self.path.exists() and time.time() - self.path.stat().st_mtime < self.stale:
            raise RuntimeError(f"job already running ({self.path.name})")
        self.path.write_text(str(os.getpid()))
        return self

    def __exit__(self, *exc):
        self.path.unlink(missing_ok=True)


def _append(file: str, rec: dict) -> None:
    STATE.mkdir(parents=True, exist_ok=True)
    with (STATE / file).open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec, default=str) + "\n")


def heartbeat(name: str, status: str, extra: dict | None = None) -> None:
    rec = {"job": name, "status": status, "at": datetime.now(timezone.utc).isoformat(), **(extra or {})}
    (STATE / f"{name}.heartbeat.json").write_text(json.dumps(rec)) if STATE.exists() else None
    try:
        from app.core.metrics import WORKER_HEARTBEAT

        WORKER_HEARTBEAT.labels(job=name).set(time.time())
    except Exception:  # noqa: BLE001,S110
        pass


def last_success(name: str) -> str | None:
    f = STATE / "runs.jsonl"
    if not f.exists():
        return None
    ok = [json.loads(line) for line in f.read_text().splitlines()]
    ok = [r for r in ok if r["job"] == name and r["status"] == "success"]
    return ok[-1]["finished_at"] if ok else None


def run_job(spec: JobSpec) -> dict:
    started = datetime.now(timezone.utc).isoformat()
    STATE.mkdir(parents=True, exist_ok=True)
    with JobLock(spec.name):
        heartbeat(spec.name, "running")

        @retry(stop=stop_after_attempt(spec.max_attempts), wait=wait_exponential(min=2, max=60))
        def attempt():
            return spec.func()

        try:
            result = attempt() or {}
            rec = {"job": spec.name, "status": "success", "started_at": started, "result": result}
        except RetryError as e:
            err = e.last_attempt.exception()
            rec = {
                "job": spec.name,
                "status": "failed",
                "started_at": started,
                "error": type(err).__name__,
                "trace": "".join(traceback.format_exception(err))[-2000:],
            }
            _append("failed_queue.jsonl", rec)
            try:
                from app.core.metrics import JOB_FAILURES

                JOB_FAILURES.labels(job=spec.name).inc()
            except Exception:  # noqa: BLE001,S110
                pass
        rec["finished_at"] = datetime.now(timezone.utc).isoformat()
        _append("runs.jsonl", rec)
        heartbeat(spec.name, rec["status"])
        return rec


def failed_jobs() -> list[dict]:
    f = STATE / "failed_queue.jsonl"
    return [json.loads(line) for line in f.read_text().splitlines()] if f.exists() else []
