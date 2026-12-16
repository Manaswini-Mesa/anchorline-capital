"""Postgres driver selection: psycopg when it loads, else pure-Python pg8000 (with SSL for Supabase)."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))

from app.db import session  # noqa: E402

SUPA = "postgresql://postgres.ref:pw@aws-0-ap-south-1.pooler.supabase.com:5432/postgres?sslmode=require"  # pragma: allowlist secret (fake test URL)


def test_psycopg_used_when_available(monkeypatch):
    monkeypatch.setattr(session, "pg_driver", lambda: "psycopg")
    url, args = session.engine_args(SUPA)
    assert url.startswith("postgresql+psycopg://") and "sslmode=require" in url
    assert args == {}


def test_pg8000_fallback_strips_sslmode_and_sets_ssl(monkeypatch):
    monkeypatch.setattr(session, "pg_driver", lambda: "pg8000")
    url, args = session.engine_args(SUPA)
    assert url.startswith("postgresql+pg8000://") and "sslmode" not in url
    assert "ssl_context" in args


@pytest.mark.parametrize("raw", ["postgres://u:p@localhost:5432/d", "postgresql://u:p@localhost:5432/d"])
def test_pg8000_local_has_no_ssl(monkeypatch, raw):
    monkeypatch.setattr(session, "pg_driver", lambda: "pg8000")
    url, args = session.engine_args(raw)
    assert url == "postgresql+pg8000://u:p@localhost:5432/d"
    assert args == {}


def test_engine_builds_with_fallback_driver(monkeypatch):
    pytest.importorskip("pg8000")
    from sqlalchemy import create_engine

    monkeypatch.setattr(session, "pg_driver", lambda: "pg8000")
    url, args = session.engine_args(SUPA)
    assert create_engine(url, connect_args=args).dialect.driver == "pg8000"
