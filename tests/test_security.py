import pytest

from app.core.logging import redact
from integrations.alpaca import connector as alpaca
from integrations.notifications import channels


@pytest.mark.parametrize(
    "text,secret",
    [
        ("calling with api_key=abc123SECRET&x=1", "abc123SECRET"),
        ("postgresql://postgres:hunter2pass@db.x.supabase.co:5432/postgres", "hunter2pass"),
        ("Authorization: Bearer tok_live_999", "tok_live_999"),
        ("https://api.telegram.org/bot123456:ABCdef/sendMessage", "123456:ABCdef"),
        ("https://discord.com/api/webhooks/111/SeCrEtToKeN", "SeCrEtToKeN"),
        ("UserID=BEAKEY123 registrationkey=BLSKEY456", "BEAKEY123"),
    ],
)
def test_redaction(text, secret):
    assert secret not in redact(text)


def test_alpaca_blocks_live_flag(monkeypatch):
    monkeypatch.setenv("ALPACA_PAPER", "false")
    with pytest.raises(alpaca.LiveTradingBlocked):
        alpaca.trading_client()


def test_alpaca_blocks_live_url(monkeypatch):
    monkeypatch.setenv("ALPACA_BASE_URL", alpaca.LIVE_URL)
    assert alpaca.validate_environment()


def test_alpaca_blocks_paid_feed(monkeypatch):
    monkeypatch.setenv("ALPACA_DATA_FEED", "sip")
    assert alpaca.validate_environment()


def test_alpaca_module_has_no_order_mutations():
    names = {n.lower() for n in dir(alpaca)}
    assert not any(w in n for n in names for w in ("submit", "replace", "cancel", "place_order"))


def test_read_only_wrapper_denies_submit(monkeypatch):
    monkeypatch.setenv("ALPACA_API_KEY_ID", "PKTEST")
    monkeypatch.setenv("ALPACA_API_SECRET_KEY", "SECRETTEST")
    acct = alpaca.ReadOnlyPaperAccount()
    with pytest.raises(AttributeError):
        acct.submit_order  # noqa: B018
    with pytest.raises(AttributeError):
        acct.cancel_orders  # noqa: B018


def test_notifications_disabled():
    with pytest.raises(channels.NotificationsDisabled):
        channels.send_discord("hello")
