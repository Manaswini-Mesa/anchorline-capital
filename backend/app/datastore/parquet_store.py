"""Partitioned Parquet store with validation, deduplication, provenance and
immutable point-in-time snapshots.

Layout:
  data/processed/<dataset>/<partition>=<value>/part-<run_id>.parquet
  data/snapshots/<dataset>/<snapshot_id>/manifest.json  (frozen file list + SHA-256)
"""

from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

from app.datastore.provenance import now_utc
from app.datastore.schemas import SCHEMAS

ROOT = Path(__file__).resolve().parents[3]


def new_run_id() -> str:
    return now_utc().replace(":", "").replace("-", "")[:15] + "-" + uuid.uuid4().hex[:6]


class ParquetStore:
    def __init__(self, root: Path | None = None, snapshots: Path | None = None):
        self.root = root or ROOT / "data" / "processed"
        self.snapshots = snapshots or ROOT / "data" / "snapshots"

    def write(
        self,
        dataset: str,
        df: pd.DataFrame,
        partition_col: str | None = None,
        run_id: str | None = None,
        validate: bool = True,
    ) -> dict:
        run_id = run_id or new_run_id()
        before = len(df)
        df = df.drop_duplicates("record_hash")
        df = df[~df["record_hash"].isin(self.existing_hashes(dataset))]
        if validate and dataset in SCHEMAS and len(df):
            df = SCHEMAS[dataset].validate(df, lazy=True)
        written = []
        groups = df.groupby(partition_col) if partition_col else [(None, df)]
        for key, part in groups:
            if part.empty:
                continue
            d = self.root / dataset / (f"{partition_col}={key}" if partition_col else "all")
            d.mkdir(parents=True, exist_ok=True)
            f = d / f"part-{run_id}.parquet"
            pq.write_table(pa.Table.from_pandas(part, preserve_index=False), f)
            written.append(f.name)
        return {
            "dataset": dataset,
            "run_id": run_id,
            "rows_written": len(df),
            "duplicates_skipped": before - len(df),
            "files": written,
        }

    def read(self, dataset: str) -> pd.DataFrame:
        d = self.root / dataset
        files = sorted(d.rglob("*.parquet")) if d.exists() else []
        if not files:
            return pd.DataFrame()
        return pd.concat([pq.read_table(f).to_pandas() for f in files], ignore_index=True)

    def existing_hashes(self, dataset: str) -> set[str]:
        df = self.read(dataset)
        return set(df["record_hash"]) if "record_hash" in df else set()

    def as_of(self, dataset: str, as_of_utc: str) -> pd.DataFrame:
        """Point-in-time view: only rows that were available at `as_of_utc`."""
        df = self.read(dataset)
        if df.empty or "first_available_at" not in df:
            raise ValueError(f"{dataset} has no first_available_at column - cannot build a PIT view")
        fa = pd.to_datetime(df["first_available_at"], utc=True, errors="coerce")
        return df[fa <= pd.Timestamp(as_of_utc)]

    def snapshot(self, dataset: str, label: str = "") -> dict:
        files = sorted((self.root / dataset).rglob("*.parquet"))
        sid = new_run_id() + (f"-{label}" if label else "")
        manifest = {
            "dataset": dataset,
            "snapshot_id": sid,
            "created_at": now_utc(),
            "files": [
                {"path": str(f.relative_to(self.root)), "sha256": hashlib.sha256(f.read_bytes()).hexdigest()}
                for f in files
            ],
        }
        out = self.snapshots / dataset / sid
        out.mkdir(parents=True, exist_ok=True)
        (out / "manifest.json").write_text(json.dumps(manifest, indent=2))
        return manifest
