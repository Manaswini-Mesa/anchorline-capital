"""SQLAlchemy engine factory. No business tables in Phase 1."""

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Declarative base for future models (none defined in Phase 1)."""


def pg_driver() -> str:
    """psycopg if its compiled parts load, else pg8000 (pure Python).
    Windows Smart App Control blocks psycopg's unsigned binary DLLs on the dev PC."""
    try:
        import psycopg  # noqa: F401

        return "psycopg"
    except ImportError:
        return "pg8000"


def normalise_url(url: str) -> str:
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        url = f"postgresql+{pg_driver()}://" + url[len("postgresql://") :]
    return url


def engine_args(url: str) -> tuple[str, dict]:
    """URL + connect_args for create_engine. pg8000 does not understand psycopg's
    `sslmode` query option, so it is removed and SSL is set with a verified context
    (always for Supabase hosts, or when sslmode asked for it)."""
    url = normalise_url(url)
    if not url.startswith("postgresql+pg8000://"):
        return url, {}
    import ssl
    from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

    parts = urlsplit(url)
    query = dict(parse_qsl(parts.query))
    sslmode = query.pop("sslmode", "")
    url = urlunsplit(parts._replace(query=urlencode(query)))
    host = parts.hostname or ""
    if sslmode in {"require", "verify-ca", "verify-full"} or host.endswith((".supabase.com", ".supabase.co")):
        return url, {"ssl_context": ssl.create_default_context()}
    return url, {}


def get_engine() -> Engine | None:
    s = get_settings()
    if not s.database_url:
        return None
    url, connect_args = engine_args(s.database_url.get_secret_value())
    # Session pooler: small pool, pre-ping to survive Supabase idle disconnects.
    return create_engine(url, connect_args=connect_args, pool_pre_ping=True, pool_size=5, max_overflow=2)


def ping() -> tuple[bool, str]:
    engine = get_engine()
    if engine is None:
        return False, "DATABASE_URL not set"
    try:
        with engine.connect() as c:
            v = c.execute(text("select version()")).scalar_one()
        return True, str(v).split(",")[0]
    except Exception as e:  # noqa: BLE001
        return False, type(e).__name__


def extensions() -> dict[str, bool]:
    """Checks pgvector + full-text search availability (read-only)."""
    engine = get_engine()
    if engine is None:
        return {}
    with engine.connect() as c:
        avail = {r[0] for r in c.execute(text("select name from pg_available_extensions"))}
        fts = c.execute(
            text("select to_tsvector('english','earnings beat') @@ to_tsquery('earning')")
        ).scalar_one()
    return {"pgvector_available": "vector" in avail, "full_text_search": bool(fts)}
