"""Catalog of simple REST connectors. Health checks are tiny read-only requests.

Specialised connectors (SEC EDGAR, Alpaca, FRED/ALFRED, BLS, FINRA, Supabase,
RSS, notifications) live in their own packages.
Metadata/licensing: configs/integration_registry.yaml"""

from integrations.common.base import RestConnector

TREASURY = RestConnector(
    id="treasury_fiscal_data",
    name="Treasury",
    base_url="https://api.fiscaldata.treasury.gov/services/api/fiscal_service",
    calls=30,
    period=60,
    health_path="/v2/accounting/od/debt_to_penny",
    health_params={"page[size]": 1, "sort": "-record_date"},
)
BEA = RestConnector(
    id="bea",
    name="BEA",
    base_url="https://apps.bea.gov/api",
    auth="query",
    key_env="BEA_API_KEY",
    key_param="UserID",
    calls=90,
    period=60,
    health_path="/data",
    health_params={"method": "GETDATASETLIST", "ResultFormat": "JSON"},
)
CENSUS = RestConnector(
    id="census",
    name="Census",
    base_url="https://api.census.gov/data",
    auth="query",
    key_env="CENSUS_API_KEY",
    key_param="key",
    calls=30,
    period=60,
    health_path="/timeseries/eits/marts",
    health_params={"get": "cell_value,time_slot_id", "time": "2024-01", "category_code": "44X72"},
)
CFTC = RestConnector(
    id="cftc_cot",
    name="CFTC COT",
    base_url="https://publicreporting.cftc.gov/resource",
    auth="header",
    key_env="CFTC_APP_TOKEN",
    key_optional=True,
    key_param="X-App-Token",
    calls=30,
    period=60,
    health_path="/6dca-aqww.json",  # Legacy futures-only; confirm dataset id on first run
    health_params={"$limit": 1},
)
GDELT = RestConnector(
    id="gdelt",
    name="GDELT",
    base_url="https://api.gdeltproject.org/api/v2",
    calls=1,
    period=5,
    min_interval=5,
    health_path="/doc/doc",
    health_params={"query": "federal reserve", "mode": "artlist", "maxrecords": 1, "format": "json"},
    # GDELT throttles per network, not only per 5 s; it often 429s for a minute or more.
    # Back off 15 s, 30 s before giving up. Fallback for the pilot: the raw 15-minute
    # files listed at http://data.gdeltproject.org/gdeltv2/lastupdate.txt (not throttled this way).
    check_retries=2,
    retry_base_delay=15.0,
)
GDELT_FILES = RestConnector(
    id="gdelt_files",
    name="GDELT 15-min",
    # Raw GDELT 2.0 event/mention/GKG files, published every 15 minutes, with source article
    # URLs. Not throttled like the doc API (verified 2026-12-16). Free; cite gdeltproject.org.
    base_url="https://data.gdeltproject.org",
    calls=1,
    period=2,
    health_path="/gdeltv2/lastupdate.txt",
    check_retries=2,
)
FINNHUB = RestConnector(
    id="finnhub",
    name="Finnhub",
    base_url="https://finnhub.io/api/v1",
    auth="header",
    key_env="FINNHUB_API_KEY",
    key_param="X-Finnhub-Token",
    calls=50,
    period=60,
    health_path="/quote",
    health_params={"symbol": "AAPL"},
    restricted_note="PROTOTYPE ONLY (licensing review)",
)
ALPHA_VANTAGE = RestConnector(
    id="alpha_vantage",
    name="Alpha Vantage",
    base_url="https://www.alphavantage.co",
    auth="query",
    key_env="ALPHA_VANTAGE_API_KEY",
    key_param="apikey",
    calls=5,
    period=60,
    health_path="/query",
    health_params={"function": "GLOBAL_QUOTE", "symbol": "IBM"},
    restricted_note="25 req/day, non-commercial",
)
MARKETAUX = RestConnector(
    id="marketaux",
    name="Marketaux",
    base_url="https://api.marketaux.com/v1",
    auth="query",
    key_env="MARKETAUX_API_KEY",
    key_param="api_token",
    calls=10,
    period=60,
    health_path="/news/all",
    health_params={"symbols": "AAPL", "limit": 1, "language": "en"},
    restricted_note="100 req/day, licensing UNVERIFIED",
)
NEWSAPI = RestConnector(
    id="newsapi",
    name="NewsAPI",
    base_url="https://newsapi.org/v2",
    auth="header",
    key_env="NEWSAPI_API_KEY",
    key_param="X-Api-Key",
    calls=5,
    period=60,
    health_path="/top-headlines",
    health_params={"category": "business", "country": "us", "pageSize": 1},
    restricted_note="DEVELOPMENT ONLY - never production",
)
NEWSCATCHER = RestConnector(
    id="newscatcher",
    name="NewsCatcher",
    base_url="https://v3-api.newscatcherapi.com/api",
    auth="header",
    key_env="NEWSCATCHER_API_KEY",
    key_optional=True,
    key_param="x-api-token",
    health_path=None,  # UNAVAILABLE: trial-only, deliberately not set up
)
NASDAQ_SYMBOLS = RestConnector(
    id="nasdaq_trader",
    name="Nasdaq symbols",
    base_url="https://www.nasdaqtrader.com",
    calls=1,
    period=60,
    health_path="/dynamic/SymDir/nasdaqlisted.txt",
)
OLLAMA = RestConnector(
    id="ollama", name="Ollama (local)", base_url="http://127.0.0.1:11434", health_path="/api/tags"
)

ALL = [
    TREASURY,
    BEA,
    CENSUS,
    CFTC,
    GDELT,
    GDELT_FILES,
    FINNHUB,
    ALPHA_VANTAGE,
    MARKETAUX,
    NEWSAPI,
    NEWSCATCHER,
    NASDAQ_SYMBOLS,
    OLLAMA,
]
