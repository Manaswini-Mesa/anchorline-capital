"""Central settings. Values come from environment / .env - never hard-coded."""

from functools import lru_cache
from pathlib import Path

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[3]


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=ROOT_DIR / ".env", env_file_encoding="utf-8", extra="ignore")

    app_env: str = "local"
    log_level: str = "INFO"
    log_json: bool = False
    frontend_origin: str = "http://localhost:3000"
    timezone: str = "America/New_York"
    notifications_enabled: bool = False
    scheduler_enabled: bool = False
    metrics_enabled: bool = True

    database_url: SecretStr | None = None
    supabase_url: str | None = None
    supabase_anon_key: SecretStr | None = None
    supabase_service_role_key: SecretStr | None = None

    sec_edgar_user_agent: str | None = None
    alpaca_api_key_id: SecretStr | None = None
    alpaca_api_secret_key: SecretStr | None = None
    alpaca_paper: bool = True
    alpaca_base_url: str = "https://paper-api.alpaca.markets"
    alpaca_data_feed: str = "iex"

    fred_api_key: SecretStr | None = None
    bea_api_key: SecretStr | None = None
    bls_api_key: SecretStr | None = None
    census_api_key: SecretStr | None = None
    finra_client_id: SecretStr | None = None
    finnhub_api_key: SecretStr | None = None
    alpha_vantage_api_key: SecretStr | None = None
    marketaux_api_key: SecretStr | None = None
    newsapi_api_key: SecretStr | None = None

    google_oauth_client_id: str | None = None
    resend_api_key: SecretStr | None = None
    mailersend_api_key: SecretStr | None = None
    telegram_bot_token: SecretStr | None = None
    discord_webhook_url: SecretStr | None = None
    sentry_dsn: SecretStr | None = None

    finbert_model_id: str = "ProsusAI/finbert"
    ollama_host: str = "http://127.0.0.1:11434"
    ollama_model: str = "llama3.2:3b"

    def configured(self) -> dict[str, bool]:
        """Which credentials are present. Booleans only - never values."""

        def has(v) -> bool:
            if v is None:
                return False
            raw = v.get_secret_value() if isinstance(v, SecretStr) else v
            return bool(str(raw).strip())

        ua = self.sec_edgar_user_agent or ""
        return {
            "database": has(self.database_url),
            "supabase": has(self.supabase_url) and has(self.supabase_anon_key),
            "sec_edgar": has(ua) and "example.com" not in ua,
            "alpaca_paper": has(self.alpaca_api_key_id) and has(self.alpaca_api_secret_key),
            "fred": has(self.fred_api_key),
            "bea": has(self.bea_api_key),
            "bls": has(self.bls_api_key),
            "census": has(self.census_api_key),
            "finra": has(self.finra_client_id),
            "gdelt": True,
            "treasury": True,
            "cftc": True,
            "finnhub": has(self.finnhub_api_key),
            "alpha_vantage": has(self.alpha_vantage_api_key),
            "marketaux": has(self.marketaux_api_key),
            "newsapi": has(self.newsapi_api_key),
            "gmail_oauth": has(self.google_oauth_client_id),
            "resend": has(self.resend_api_key),
            "mailersend": has(self.mailersend_api_key),
            "telegram": has(self.telegram_bot_token),
            "discord": has(self.discord_webhook_url),
            "sentry": has(self.sentry_dsn),
        }


@lru_cache
def get_settings() -> Settings:
    return Settings()
