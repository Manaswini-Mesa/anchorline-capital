from integrations.sec_edgar.filings import base_form, dedupe, is_amendment, parse_recent_filings

SAMPLE = {
    "cik": "320193",
    "filings": {
        "recent": {
            "accessionNumber": ["0000320193-26-000001", "0000320193-26-000002", "0000320193-26-000002"],
            "form": ["10-K", "10-K/A", "10-K/A"],
            "filingDate": ["2026-11-01", "2026-11-20", "2026-11-20"],
            "reportDate": ["2026-09-30", "2026-09-30", "2026-09-30"],
            "acceptanceDateTime": [
                "2026-11-01T16:30:12.000Z",
                "2026-11-20T08:01:00.000Z",
                "2026-11-20T08:01:00.000Z",
            ],
            "primaryDocument": ["a10k.htm", "a10ka.htm", "a10ka.htm"],
        }
    },
}


def test_amendment_detection():
    assert is_amendment("10-K/A") and not is_amendment("10-K") and base_form("8-K/A") == "8-K"


def test_parse_and_dedupe():
    recs = parse_recent_filings(SAMPLE, forms=["10-K"])
    assert len(recs) == 3
    uniq = dedupe(recs)
    assert len(uniq) == 2
    assert uniq[1].is_amendment and uniq[1].amends_form == "10-K"
    assert uniq[0].cik == "0000320193"
    assert uniq[0].acceptance_datetime.startswith("2026-11-01T16:30")
    assert uniq[0].document_url().endswith("/320193/000032019326000001/a10k.htm")
