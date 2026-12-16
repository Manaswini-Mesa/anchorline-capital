"""Minimal FastAPI app - health checks and metrics only. No business logic in Phase 1."""

import platform
from datetime import datetime, timezone

from fastapi import FastAPI, Response
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings
from app.core.logging import setup_logging
from app.core.monitoring import init_sentry
from app.core.tracing import init_tracing

settings = get_settings()
setup_logging(settings.log_level, settings.log_json)
init_sentry()

app = FastAPI(title="Anchorline Capital API", version="0.0.1")
init_tracing(app)
app.add_middleware(
    CORSMiddleware, allow_origins=[settings.frontend_origin], allow_methods=["GET"], allow_headers=["*"]
)


@app.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "service": "anchorline-backend",
        "env": settings.app_env,
        "python": platform.python_version(),
        "time": datetime.now(timezone.utc).isoformat(),
        "scheduler_enabled": settings.scheduler_enabled,
    }


@app.get("/health/config")
def health_config() -> dict:
    """Which integrations have credentials (true/false). Never returns values."""
    return {"configured": settings.configured()}


@app.get("/health/db")
def health_db() -> dict:
    from app.core.metrics import DB_UP
    from app.db.session import ping

    ok, detail = ping()
    DB_UP.set(1 if ok else 0)
    return {"database": "ok" if ok else "unavailable", "detail": detail}


@app.get("/metrics")
def metrics() -> Response:
    from prometheus_client import CONTENT_TYPE_LATEST, generate_latest

    if not settings.metrics_enabled:
        return Response(status_code=404)
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
