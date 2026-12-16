"""Supabase - free tier: 2 active projects, 500 MB DB each, 1 GB storage;
paused after ~1 week of low activity (restorable from the dashboard)."""

import httpx

from integrations.common.env import env
from integrations.common.result import CheckResult

CONFIG = {
    "name": "supabase",
    "env_vars": ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "DATABASE_URL"],
}


def api_check() -> CheckResult:
    url, key = env("SUPABASE_URL"), env("SUPABASE_ANON_KEY")
    if not (url and key):
        return CheckResult(
            "Supabase API", "waiting_for_credentials", "Set SUPABASE_URL and SUPABASE_ANON_KEY"
        )
    try:
        r = httpx.get(f"{url.rstrip('/')}/auth/v1/health", headers={"apikey": key}, timeout=15)
    except httpx.HTTPError as e:
        return CheckResult("Supabase API", "failed", type(e).__name__)
    if r.status_code == 200:
        return CheckResult("Supabase API", "ok", "project reachable")
    return CheckResult(
        "Supabase API", "failed", f"HTTP {r.status_code} (paused project? resume in dashboard)"
    )


def storage_check() -> CheckResult:
    url, key = env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY")
    if not (url and key):
        return CheckResult(
            "Supabase Storage", "waiting_for_credentials", "needs SUPABASE_SERVICE_ROLE_KEY (server)"
        )
    try:
        r = httpx.get(
            f"{url.rstrip('/')}/storage/v1/bucket",
            headers={"apikey": key, "Authorization": f"Bearer {key}"},
            timeout=15,
        )
    except httpx.HTTPError as e:
        return CheckResult("Supabase Storage", "failed", type(e).__name__)
    return CheckResult(
        "Supabase Storage", "ok" if r.status_code == 200 else "failed", f"HTTP {r.status_code}"
    )


def db_check() -> CheckResult:
    url = env("DATABASE_URL")
    if not url:
        return CheckResult("Postgres", "waiting_for_credentials", "Set DATABASE_URL")
    from sqlalchemy import create_engine, text

    # Same driver choice as the app: psycopg, or pure-Python pg8000 when Windows
    # Smart App Control blocks psycopg's DLLs (SSL handled for Supabase hosts).
    from app.db.session import engine_args

    url, connect_args = engine_args(url)
    try:
        with create_engine(url, connect_args=connect_args, pool_pre_ping=True).connect() as c:
            v = c.execute(text("select version()")).scalar_one()
    except Exception as e:  # noqa: BLE001 - never echo the URL
        return CheckResult("Postgres", "failed", type(e).__name__)
    return CheckResult("Postgres", "ok", str(v).split(",")[0])
