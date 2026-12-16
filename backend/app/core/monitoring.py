"""Optional Sentry error monitoring (disabled unless SENTRY_DSN is set)."""

from .config import get_settings


def init_sentry() -> bool:
    s = get_settings()
    if not s.sentry_dsn or not s.sentry_dsn.get_secret_value().strip():
        return False
    import sentry_sdk

    sentry_sdk.init(
        dsn=s.sentry_dsn.get_secret_value(),
        environment=s.app_env,
        traces_sample_rate=0.0,
        send_default_pii=False,
    )
    return True
