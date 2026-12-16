from pathlib import Path

import httpx
import pytest

from integrations.rss.connector import parse_feed
from integrations.scraping.cache import HttpCache
from integrations.scraping.dedupe import Deduper, normalise_url
from integrations.scraping.extract import extract_article, find_tickers
from integrations.scraping.fetcher import PoliteFetcher
from integrations.scraping.health import SourceHealth
from integrations.scraping.policy import PolicyViolation, SourcePolicy, looks_access_controlled

FIX = Path(__file__).resolve().parents[1] / "integrations" / "scraping" / "fixtures"


def approved_policy():
    return SourcePolicy(
        defaults={"user_agent": "TestBot", "min_interval_seconds": 0, "timeout_seconds": 5},
        sources={
            "news.example.com": {
                "domain": "news.example.com",
                "status": "approved",
                "terms_reviewed": True,
                "min_interval_seconds": 0,
            }
        },
    )


def test_real_allowlist_approves_nothing_in_phase1():
    pol = SourcePolicy.load()
    for domain in pol.sources:
        with pytest.raises(PolicyViolation):
            pol.source_for(f"https://{domain}/x")


def test_unlisted_domain_rejected():
    with pytest.raises(PolicyViolation):
        approved_policy().source_for("https://unknown.example.org/page")


def test_robots_disallow_blocks(tmp_path):
    def handler(req):
        if req.url.path == "/robots.txt":
            return httpx.Response(200, text="User-agent: *\nDisallow: /private")
        return httpx.Response(200, text="ok")

    f = PoliteFetcher(
        approved_policy(),
        HttpCache(tmp_path / "c"),
        SourceHealth(tmp_path / "h.json"),
        transport=httpx.MockTransport(handler),
    )
    with pytest.raises(PolicyViolation):
        f.fetch("https://news.example.com/private/x")
    assert f.fetch("https://news.example.com/public").status == 200


def test_paywall_and_captcha_are_not_bypassed(tmp_path):
    def handler(req):
        if req.url.path == "/robots.txt":
            return httpx.Response(404)
        return httpx.Response(200, text="<div class='g-recaptcha'></div>")

    f = PoliteFetcher(
        approved_policy(),
        HttpCache(tmp_path / "c"),
        SourceHealth(tmp_path / "h.json"),
        transport=httpx.MockTransport(handler),
    )
    with pytest.raises(PolicyViolation):
        f.fetch("https://news.example.com/a")
    assert looks_access_controlled(402, "") and looks_access_controlled(403, "")


def test_conditional_request_uses_cache(tmp_path):
    state = {"n": 0}

    def handler(req):
        if req.url.path == "/robots.txt":
            return httpx.Response(404)
        state["n"] += 1
        if req.headers.get("If-None-Match") == '"v1"':
            return httpx.Response(304)
        return httpx.Response(200, text="body-v1", headers={"ETag": '"v1"'})

    f = PoliteFetcher(
        approved_policy(),
        HttpCache(tmp_path / "c"),
        SourceHealth(tmp_path / "h.json"),
        transport=httpx.MockTransport(handler),
    )
    assert f.fetch("https://news.example.com/a").body == "body-v1"
    second = f.fetch("https://news.example.com/a")
    assert second.status == 304 and second.from_cache and second.body == "body-v1"


def test_extract_fixture():
    a = extract_article((FIX / "sample_article.html").read_text(), "https://news.example.com/x?utm_source=t")
    assert a.title == "Example Corp Reports Fourth-Quarter Results"
    assert a.author == "Jane Analyst"
    assert a.published_at.startswith("2026-12-15T13:30")
    assert a.canonical_url.endswith("example-corp-results")
    assert "EXMP" in a.tickers and a.content_hash
    assert "missing_title" not in a.quality_issues


def test_ticker_filter_with_known_set():
    assert find_tickers("Buy $ZZZZ and (NYSE: IBM)", known={"IBM"}) == ["IBM"]


def test_dedupe_by_url_and_hash():
    d = Deduper()
    assert normalise_url("https://News.example.com/a/?utm_source=x&b=2") == "https://news.example.com/a?b=2"
    assert not d.is_duplicate("https://news.example.com/a?utm_source=x", None, "h1")
    assert d.is_duplicate("https://news.example.com/a", None, None)
    assert d.is_duplicate("https://other.example.com/z", None, "h1")


def test_feed_parsing():
    items = parse_feed(
        (FIX / "sample_feed.xml").read_text(), "https://news.example.com/feed", "2026-12-16T00:00:00Z"
    )
    assert len(items) == 2 and items[0]["title"] == "Synthetic item one" and items[0]["first_seen_at"]
