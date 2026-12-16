# Historical Data & Backtesting Readiness

## The four timestamps (stored on every record — `backend/app/datastore/provenance.py`)
| Column | Meaning | Example |
|---|---|---|
| `event_date` | When it happened / period described | Quarter ended 2026-09-30 |
| `published_at` | When the source says it was published | Press release 08:30 ET |
| `first_available_at` | Earliest moment **we could have known it**. Backtests filter on this | SEC `acceptanceDateTime`; ALFRED `realtime_start`; GDELT first-seen |
| `retrieved_at` | When our system downloaded it | Our ingest time |

`ParquetStore.as_of(dataset, timestamp)` returns only rows with `first_available_at <= timestamp`. That is the guard against look-ahead bias.

## Tooling prepared (all tested offline)
- **Date-range ingestion + pagination**: `HistoricalDownloader` (chunking, page tokens)
- **Validation**: Pandera schemas for bars, macro observations, filings, news (`schemas.py`)
- **Parquet storage**: partitioned, append-only parts per ingest run
- **Deduplication**: `record_hash` per row; re-ingesting the same data writes 0 rows
- **Point-in-time snapshots**: frozen manifest with SHA-256 per file (`snapshot()`)
- **Provenance**: source id/URL + run id on every row
- **Missing-data reports**: NYSE sessions with no bar, per symbol (`missing.py`)

## Dataset-by-dataset assessment
| Dataset | Free source | Coverage | Point-in-time accurate? | Survivorship-bias-free? | Gaps / licensing |
|---|---|---|---|---|---|
| Stock prices & volume | Alpaca IEX | Since 2016 | As-traded bars; adjustments selectable | **UNVERIFIED** (delisted-symbol coverage not confirmed) | IEX volume ≠ consolidated volume; pre-2016 **unavailable free** |
| SEC filings | EDGAR | 1994/95 → now | **Yes** (acceptance time) | **Yes** (all filers kept) | Pre-1994 paper only |
| Financial statements | EDGAR XBRL companyfacts | ~2009 → now | **Reconstructable** via each fact's `filed` date | Yes | Pre-XBRL statements need HTML parsing |
| Company announcements | SEC 8-K | 1994 → now | Yes | Yes | IR-site releases need per-site approval |
| News | GDELT (+ approved RSS) | Events 1979 →; DOC API window limited | First-seen timestamp | n/a | **No free full-text news archive**; NewsAPI free = 1 month, dev-only |
| Earnings (dates/results) | SEC 8-K Item 2.02 | Long history | Yes | Yes | **No free licensed consensus estimates** (analyst EPS estimates: UNAVAILABLE free) |
| Economic indicators | FRED/BLS/BEA/Treasury | Decades | **Only via ALFRED** | n/a | FRED commercial terms restricted |
| Macroeconomic revisions | ALFRED vintages | Since vintage tracking per series | **Yes** | n/a | Some series have short vintage history |
| Corporate actions | Alpaca corporate actions | UNVERIFIED depth | Announcement vs ex-date both needed | UNVERIFIED | Verify on first pull |
| Ticker changes | SEC former names | Partial | Partial | Partial | **No free complete history** |
| Delisted companies | SEC filings | Yes (filings) | Yes | Filings yes, **prices UNVERIFIED** | No free survivorship-free price set confirmed |

## Honest conclusion
Free sources do **not** give complete, survivorship-bias-free historical market coverage. For Phase 2 research:
- Treat price backtests from 2016 onward on IEX data as **indicative only**.
- Use SEC acceptance times and ALFRED vintages for event and macro point-in-time logic. These are strong.
- Record every gap in `data/reports/` missing-data reports rather than filling it.
