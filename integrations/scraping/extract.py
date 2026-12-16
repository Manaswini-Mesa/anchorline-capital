"""Article extraction: canonical URL, title, author, publication timestamp, main
text (trafilatura), JSON-LD (extruct), ticker detection, content hash, quality checks."""

from __future__ import annotations

import hashlib
import re
from dataclasses import asdict, dataclass, field
from datetime import timezone
from urllib.parse import urlsplit

import dateparser
from lxml import html as lxml_html

TICKER_PATTERNS = [
    re.compile(r"\((?:NYSE|NASDAQ|Nasdaq|NYSE American|AMEX|NYSE Arca)\s*:\s*([A-Z.]{1,6})\)"),
    re.compile(r"(?<![A-Za-z0-9])\$([A-Z]{1,5})(?![A-Za-z])"),
]


@dataclass
class Article:
    url: str
    canonical_url: str | None
    title: str | None
    author: str | None
    published_at: str | None  # publication time claimed by the page (UTC ISO)
    first_seen_at: str | None  # when WE first saw it (set by caller)
    retrieved_at: str | None
    text: str | None
    tickers: list[str] = field(default_factory=list)
    content_hash: str | None = None
    quality_issues: list[str] = field(default_factory=list)
    source_domain: str | None = None

    def to_dict(self) -> dict:
        return asdict(self)


def _norm_date(value: str | None) -> str | None:
    if not value:
        return None
    dt = dateparser.parse(value, settings={"RETURN_AS_TIMEZONE_AWARE": True, "TO_TIMEZONE": "UTC"})
    return dt.astimezone(timezone.utc).isoformat() if dt else None


def _jsonld(html_text: str, url: str) -> dict:
    try:
        import extruct

        data = extruct.extract(html_text, base_url=url, syntaxes=["json-ld"], uniform=True)
        for item in data.get("json-ld", []):
            t = item.get("@type")
            types = t if isinstance(t, list) else [t]
            if any(x in ("NewsArticle", "Article", "BlogPosting", "Report") for x in types):
                return item
    except Exception:  # noqa: BLE001,S110 - malformed JSON-LD is common
        pass
    return {}


def find_tickers(text: str, known: set[str] | None = None) -> list[str]:
    found: set[str] = set()
    for pat in TICKER_PATTERNS:
        found.update(m.group(1).upper() for m in pat.finditer(text or ""))
    if known is not None:
        found &= known
    return sorted(found)


def content_hash(text: str | None) -> str | None:
    if not text:
        return None
    norm = re.sub(r"\s+", " ", text).strip().lower()
    return hashlib.sha256(norm.encode()).hexdigest()


def _author_name(author) -> str | None:
    if isinstance(author, list):
        return ", ".join(a.get("name", "") if isinstance(a, dict) else str(a) for a in author) or None
    if isinstance(author, dict):
        return author.get("name")
    return author


def extract_article(
    html_text: str, url: str, retrieved_at: str | None = None, known_tickers: set[str] | None = None
) -> Article:
    import trafilatura

    tree = lxml_html.fromstring(html_text)
    canon = tree.xpath('//link[@rel="canonical"]/@href')
    meta = trafilatura.extract_metadata(html_text)
    body = trafilatura.extract(html_text, include_comments=False, include_tables=False) or None
    ld = _jsonld(html_text, url)
    og_time = next(iter(tree.xpath('//meta[@property="article:published_time"]/@content')), None)

    title = (
        ld.get("headline")
        or (meta.title if meta else None)
        or (tree.findtext(".//title") or "").strip()
        or None
    )
    author = _author_name(ld.get("author")) or (meta.author if meta else None)
    published = _norm_date(ld.get("datePublished") or og_time or (meta.date if meta else None))

    art = Article(
        url=url,
        canonical_url=canon[0] if canon else None,
        title=title,
        author=author,
        published_at=published,
        first_seen_at=None,
        retrieved_at=retrieved_at,
        text=body,
        source_domain=urlsplit(url).hostname,
    )
    art.tickers = find_tickers(" ".join(filter(None, [title, body])), known_tickers)
    art.content_hash = content_hash(body)
    art.quality_issues = quality_check(art)
    return art


def quality_check(a: Article, min_chars: int = 200) -> list[str]:
    issues = []
    if not a.title:
        issues.append("missing_title")
    if not a.published_at:
        issues.append("missing_publication_date")
    if not a.text or len(a.text) < min_chars:
        issues.append("text_too_short")
    if not a.canonical_url:
        issues.append("missing_canonical_url")
    return issues
