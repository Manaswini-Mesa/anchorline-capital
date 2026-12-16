"""Historical downloader template: date-range chunking + pagination.

Sources plug in `fetch_page(start, end, page_token) -> (rows, next_token)`.
Nothing downloads unless a worker job explicitly calls `run()`."""

from __future__ import annotations

from collections.abc import Callable, Iterator
from dataclasses import dataclass
from datetime import date, timedelta

import pandas as pd

FetchPage = Callable[[date, date, str | None], tuple[list[dict], str | None]]


def date_chunks(start: date, end: date, days: int) -> Iterator[tuple[date, date]]:
    cur = start
    while cur <= end:
        nxt = min(cur + timedelta(days=days - 1), end)
        yield cur, nxt
        cur = nxt + timedelta(days=1)


@dataclass
class HistoricalDownloader:
    source_id: str
    fetch_page: FetchPage
    chunk_days: int = 30
    max_pages_per_chunk: int = 1000

    def run(self, start: date, end: date) -> pd.DataFrame:
        frames = []
        for a, b in date_chunks(start, end, self.chunk_days):
            token, pages = None, 0
            while True:
                rows, token = self.fetch_page(a, b, token)
                if rows:
                    frames.append(pd.DataFrame(rows))
                pages += 1
                if not token or pages >= self.max_pages_per_chunk:
                    break
        return pd.concat(frames, ignore_index=True) if frames else pd.DataFrame()
