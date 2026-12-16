"""Provenance columns every stored dataset must carry.

Four distinct timestamps (never conflate them):
  event_date          - when the thing happened / the period it describes
  published_at        - when the source says it was published
  first_available_at  - earliest moment WE could have known it (SEC acceptanceDateTime,
                        GDELT first-seen, ALFRED realtime_start). Backtests filter on THIS.
  retrieved_at        - when our system downloaded this copy
"""

from __future__ import annotations

from datetime import datetime, timezone

import pandas as pd

PROVENANCE_COLUMNS = [
    "source_id",
    "source_url",
    "event_date",
    "published_at",
    "first_available_at",
    "retrieved_at",
    "ingest_run_id",
    "record_hash",
]


def now_utc() -> str:
    return datetime.now(timezone.utc).isoformat()


def add_provenance(
    df: pd.DataFrame,
    source_id: str,
    run_id: str,
    source_url: str | None = None,
    event_col: str | None = None,
    published_col: str | None = None,
    first_available_col: str | None = None,
) -> pd.DataFrame:
    payload_cols = list(df.columns)
    out = df.copy()
    out["record_hash"] = (
        pd.util.hash_pandas_object(df[payload_cols], index=False).astype("uint64").astype(str)
    )
    out["source_id"] = source_id
    out["source_url"] = source_url
    out["event_date"] = out[event_col].astype(str) if event_col else None
    out["published_at"] = out[published_col].astype(str) if published_col else None
    out["first_available_at"] = out[first_available_col].astype(str) if first_available_col else None
    out["retrieved_at"] = now_utc()
    out["ingest_run_id"] = run_id
    return out
