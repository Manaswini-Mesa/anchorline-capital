# database/

Phase 1: connection support only. **No application tables yet.**

- Engine factory: `backend/app/db/session.py` (SQLAlchemy 2 + psycopg 3, small pool + pre-ping for the Supabase **session pooler**)
- Migrations: `backend/alembic/` (empty `versions/`)
- Health: `GET /health/db`; `python -m integrations.supabase.test_connection` (API, Storage, Postgres)
- Extensions check: `from app.db.session import extensions; extensions()` → pgvector available? full-text search works?

## Supabase project setup (when you approve)
1. supabase.com → Sign up (GitHub login) → **New project**, plan **Free**, region **South Asia (Mumbai)**; save the DB password in a password manager.
2. **Connect** → copy the **Session pooler** URI → `DATABASE_URL` (works on IPv4 networks).
3. **Project Settings → API** → `SUPABASE_URL`, `anon` key, `service_role` key (server only).
4. **Database → Extensions** → enable `vector` (pgvector) when Phase 2 needs it.
5. **Storage** → create a **private** bucket `anchorline-raw` (`SUPABASE_STORAGE_BUCKET`).
6. **Access control:** enable Row Level Security on every table you create. The anon key must never read unprotected tables.

## Migrations (Phase 2)
```powershell
cd backend
..\.venv\Scripts\alembic revision --autogenerate -m "describe change"
..\.venv\Scripts\alembic upgrade head
```

## Backup / restore (Free plan has no automatic backups)
```powershell
pg_dump "$env:DATABASE_URL" -Fc -f ..\backups\anchorline-$(Get-Date -f yyyyMMdd).dump
pg_restore --clean -d "$env:DATABASE_URL" ..\backups\anchorline-YYYYMMDD.dump
```
Requires PostgreSQL client tools (`winget install PostgreSQL.PostgreSQL` installs the full server; the client tools are included).
Local alternative: `docker compose up -d db` (Postgres 16 + pgvector on 127.0.0.1:5432).
