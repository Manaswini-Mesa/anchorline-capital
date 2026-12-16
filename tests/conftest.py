import pytest


@pytest.fixture(autouse=True)
def _safe_env(monkeypatch):
    """Tests always run with Phase-1 safe settings and no real credentials."""
    for k in ("ALPACA_API_KEY_ID", "ALPACA_API_SECRET_KEY", "FRED_API_KEY", "DATABASE_URL", "SUPABASE_URL"):
        monkeypatch.delenv(k, raising=False)
    monkeypatch.setenv("ALPACA_PAPER", "true")
    monkeypatch.setenv("ALPACA_BASE_URL", "https://paper-api.alpaca.markets")
    monkeypatch.setenv("ALPACA_DATA_FEED", "iex")
    monkeypatch.setenv("NOTIFICATIONS_ENABLED", "false")
    monkeypatch.setenv("SCHEDULER_ENABLED", "false")
