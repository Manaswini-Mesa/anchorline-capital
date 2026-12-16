"""Pandera validation schemas for raw ingested datasets (not business tables)."""

import pandera.pandas as pa
from pandera.pandas import Check, Column, DataFrameSchema

PROVENANCE = {
    "source_id": Column(str),
    "retrieved_at": Column(str),
    "ingest_run_id": Column(str),
    "record_hash": Column(str, unique=True),
}

DAILY_BARS = DataFrameSchema(
    {
        "symbol": Column(str, Check.str_matches(r"^[A-Z.\-]{1,10}$")),
        "date": Column(pa.DateTime),
        "open": Column(float, Check.gt(0)),
        "high": Column(float, Check.gt(0)),
        "low": Column(float, Check.gt(0)),
        "close": Column(float, Check.gt(0)),
        "volume": Column(float, Check.ge(0)),
        "feed": Column(str, Check.isin(["iex", "sip"])),
        **PROVENANCE,
    },
    checks=[Check(lambda d: d["high"] >= d["low"], error="high < low")],
    coerce=True,
)

MACRO_OBSERVATIONS = DataFrameSchema(
    {
        "series_id": Column(str),
        "date": Column(pa.DateTime),
        "value": Column(float, nullable=True),  # FRED "." -> NaN (missing, NOT zero)
        "realtime_start": Column(pa.DateTime, nullable=True),
        "realtime_end": Column(pa.DateTime, nullable=True),
        **PROVENANCE,
    },
    coerce=True,
)

FILINGS = DataFrameSchema(
    {
        "cik": Column(str, Check.str_length(10, 10)),
        "accession_number": Column(str, unique=True),
        "form": Column(str),
        "filing_date": Column(pa.DateTime),
        "acceptance_datetime": Column(pa.DateTime, nullable=True),
        "is_amendment": Column(bool),
        **PROVENANCE,
    },
    coerce=True,
)

NEWS_ITEMS = DataFrameSchema(
    {
        "url": Column(str),
        "title": Column(str, nullable=True),
        "published_at": Column(str, nullable=True),
        "first_available_at": Column(str),
        "content_hash": Column(str, nullable=True),
        **PROVENANCE,
    },
    coerce=True,
)

SCHEMAS = {
    "daily_bars": DAILY_BARS,
    "macro_observations": MACRO_OBSERVATIONS,
    "filings": FILINGS,
    "news_items": NEWS_ITEMS,
}
