"""Connector behaviour with mocked HTTP (no network)."""

import httpx

from integrations import catalog
from integrations.common.http import ApiClient
from integrations.common.ratelimit import RateLimiter


def test_waiting_for_credentials_without_key(monkeypatch):
    monkeypatch.delenv("BEA_API_KEY", raising=False)
    assert catalog.BEA.check().status == "waiting_for_credentials"


def test_no_key_source_ok_with_mock():
    t = httpx.MockTransport(lambda req: httpx.Response(200, json={"data": []}))
    assert catalog.TREASURY.check(transport=t).status == "ok"


def test_query_key_is_sent_but_not_in_logs(monkeypatch, caplog):
    seen = {}

    def handler(req):
        seen["url"] = str(req.url)
        return httpx.Response(200, json={})

    monkeypatch.setenv("BEA_API_KEY", "SECRETBEA")
    catalog.BEA.check(transport=httpx.MockTransport(handler))
    assert "UserID=SECRETBEA" in seen["url"]
    assert "SECRETBEA" not in caplog.text


def test_retry_on_429_then_success(monkeypatch):
    calls = {"n": 0}

    def handler(req):
        calls["n"] += 1
        return httpx.Response(429, headers={"Retry-After": "0"}) if calls["n"] == 1 else httpx.Response(200)

    c = ApiClient("t", "https://x.test", RateLimiter(100, 1), transport=httpx.MockTransport(handler))
    assert c.get("/a").status_code == 200 and calls["n"] == 2


def test_newscatcher_is_not_set_up():
    assert catalog.NEWSCATCHER.check().status == "skipped"
