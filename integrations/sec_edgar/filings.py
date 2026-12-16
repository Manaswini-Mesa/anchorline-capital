"""Filing metadata normalisation: timestamps, duplicate and amendment detection.
Pure functions (no network) - unit-tested offline."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone


@dataclass(frozen=True)
class FilingRecord:
    cik: str
    accession_number: str  # globally unique per filing -> dedupe key
    form: str
    filing_date: str  # date filed (YYYY-MM-DD)
    report_date: str | None  # period of report = event/period date
    acceptance_datetime: str | None  # first public availability -> point-in-time anchor
    primary_document: str | None
    is_amendment: bool
    amends_form: str | None
    retrieved_at: str  # when WE fetched it

    @property
    def dedupe_key(self) -> str:
        return self.accession_number.replace("-", "")

    def document_url(self) -> str | None:
        if not self.primary_document:
            return None
        return f"https://www.sec.gov/Archives/edgar/data/{int(self.cik)}/{self.dedupe_key}/{self.primary_document}"


def is_amendment(form: str) -> bool:
    return form.strip().upper().endswith("/A")


def base_form(form: str) -> str:
    return form[:-2] if is_amendment(form) else form


def parse_recent_filings(submissions_json: dict, forms: list[str] | None = None) -> list[FilingRecord]:
    """Turn data.sec.gov submissions 'filings.recent' columns into records."""
    recent = submissions_json.get("filings", {}).get("recent", {})
    cik = str(submissions_json.get("cik", "")).zfill(10)
    now = datetime.now(timezone.utc).isoformat()
    n = len(recent.get("accessionNumber", []))
    wanted = {f.upper() for f in forms} if forms else None

    def col(name: str, i: int):
        vals = recent.get(name) or [None] * n
        return vals[i] or None

    out: list[FilingRecord] = []
    for i in range(n):
        form = recent["form"][i]
        if wanted and base_form(form).upper() not in wanted:
            continue
        out.append(
            FilingRecord(
                cik=cik,
                accession_number=recent["accessionNumber"][i],
                form=form,
                filing_date=recent["filingDate"][i],
                report_date=col("reportDate", i),
                acceptance_datetime=col("acceptanceDateTime", i),
                primary_document=col("primaryDocument", i),
                is_amendment=is_amendment(form),
                amends_form=base_form(form) if is_amendment(form) else None,
                retrieved_at=now,
            )
        )
    return out


def dedupe(records: list[FilingRecord], seen: set[str] | None = None) -> list[FilingRecord]:
    seen = set() if seen is None else seen
    unique = []
    for r in records:
        if r.dedupe_key not in seen:
            seen.add(r.dedupe_key)
            unique.append(r)
    return unique
