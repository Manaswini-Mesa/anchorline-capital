"""User-Agent privacy and per-connector retry behaviour (offline, mocked transport)."""

import httpx

from integrations import catalog
from integrations.common.base import RestConnector


def test_generic_connectors_do_not_send_sec_contact(monkeypatch):
    monkeypatch.setenv("SEC_EDGAR_USER_AGENT", "Jane Doe jane@example.com")
    seen = {}

    def handler(req: httpx.Request) -> httpx.Response:
        seen["ua"] = req.headers.get("User-Agent", "")
        return httpx.Response(200, json={})

    catalog.TREASURY.get("/x", transport=httpx.MockTransport(handler), max_retries=0)
    assert "jane@example.com" not in seen["ua"]
    assert seen["ua"].startswith("AnchorlineCapital/")


def test_check_retries_then_succeeds(monkeypatch):
    monkeypatch.setattr("integrations.common.http.time.sleep", lambda s: None)
    calls = {"n": 0}

    def handler(req: httpx.Request) -> httpx.Response:
        calls["n"] += 1
        return httpx.Response(429 if calls["n"] < 3 else 200, json={})

    c = RestConnector(id="t", name="T", base_url="https://t.test", health_path="/h", check_retries=2)
    assert c.check(transport=httpx.MockTransport(handler)).status == "ok"
    assert calls["n"] == 3


def test_check_without_retries_fails_fast(monkeypatch):
    monkeypatch.setattr("integrations.common.http.time.sleep", lambda s: None)
    c = RestConnector(id="t", name="T", base_url="https://t.test", health_path="/h")
    r = c.check(transport=httpx.MockTransport(lambda req: httpx.Response(429)))
    assert r.status == "failed" and "429" in r.detail


def test_gdelt_backs_off_longer():
    assert catalog.GDELT.check_retries >= 2 and catalog.GDELT.retry_base_delay >= 10
