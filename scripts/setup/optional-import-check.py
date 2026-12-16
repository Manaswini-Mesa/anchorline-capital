"""Check that each optional library loads on this PC (Smart App Control can block
unsigned compiled files). Run:  .venv\\Scripts\\python scripts\\setup\\optional-import-check.py"""

import importlib
import warnings

warnings.filterwarnings("ignore")
for m in [
    "playwright.sync_api",
    "scrapy",
    "dvc",
    "celery",
    "redis",
    "resend",
    "googleapiclient.discovery",
    "google_auth_oauthlib",
    "opentelemetry.sdk",
    "trafilatura",
    "extruct",
    "feedparser",
    "dateparser",
    "bs4",
    "lxml.html",
    "pyarrow",
    "pandera",
    "exchange_calendars",
    "psycopg",
]:
    try:
        importlib.import_module(m)
        print(f"OK      {m}")
    except Exception as e:  # noqa: BLE001
        print(f"BLOCKED {m:<26}{type(e).__name__}: {str(e).splitlines()[0][:100]}")
