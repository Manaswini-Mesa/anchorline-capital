import pandas as pd
import pandera.errors
import pytest

from app.datastore.downloader import HistoricalDownloader, date_chunks
from app.datastore.missing import missing_bars_report
from app.datastore.parquet_store import ParquetStore
from app.datastore.provenance import add_provenance


def bars():
    df = pd.DataFrame(
        {
            "symbol": ["SPY", "SPY"],
            "date": ["2026-12-14", "2026-12-15"],
            "open": [600.0, 601.0],
            "high": [605.0, 606.0],
            "low": [598.0, 599.0],
            "close": [602.0, 603.0],
            "volume": [1e6, 1.1e6],
            "feed": ["iex", "iex"],
        }
    )
    return add_provenance(df, "alpaca", "run1", event_col="date", first_available_col="date")


def test_write_dedupes_and_reads(tmp_path):
    st = ParquetStore(tmp_path / "p", tmp_path / "s")
    r1 = st.write("daily_bars", bars(), partition_col="symbol")
    r2 = st.write("daily_bars", bars(), partition_col="symbol")
    assert r1["rows_written"] == 2 and r2["rows_written"] == 0 and r2["duplicates_skipped"] == 2
    assert len(st.read("daily_bars")) == 2


def test_point_in_time_view(tmp_path):
    st = ParquetStore(tmp_path / "p", tmp_path / "s")
    st.write("daily_bars", bars())
    assert len(st.as_of("daily_bars", "2026-12-14T23:59:59Z")) == 1


def test_snapshot_manifest(tmp_path):
    st = ParquetStore(tmp_path / "p", tmp_path / "s")
    st.write("daily_bars", bars())
    m = st.snapshot("daily_bars", "test")
    assert m["files"] and len(m["files"][0]["sha256"]) == 64


def test_validation_rejects_bad_rows(tmp_path):
    bad = bars()
    bad.loc[0, "high"] = 1.0  # high < low
    with pytest.raises(pandera.errors.SchemaErrors):
        ParquetStore(tmp_path / "p", tmp_path / "s").write("daily_bars", bad)


def test_missing_bars_report_uses_nyse_calendar():
    rep = missing_bars_report(bars(), "2026-12-14", "2026-12-18")
    assert rep.iloc[0]["expected_sessions"] == 5 and rep.iloc[0]["missing"] == 3


def test_downloader_pagination():
    def fetch(a, b, token):
        return ([{"d": str(a), "p": token or "1"}], None if token else "2")

    df = HistoricalDownloader("x", fetch, chunk_days=10).run(
        pd.Timestamp("2026-01-01").date(), pd.Timestamp("2026-01-15").date()
    )
    assert (
        len(list(date_chunks(pd.Timestamp("2026-01-01").date(), pd.Timestamp("2026-01-15").date(), 10))) == 2
    )
    assert len(df) == 4
