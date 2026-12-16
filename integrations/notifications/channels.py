"""Notification channel templates. Sending is HARD-DISABLED unless
NOTIFICATIONS_ENABLED=true (Phase 1 keeps it false). No mailbox scopes requested."""

from __future__ import annotations

import httpx

from integrations.common.env import env
from integrations.common.result import CheckResult


class NotificationsDisabled(RuntimeError):
    pass


def _guard() -> None:
    if (env("NOTIFICATIONS_ENABLED", "false") or "").lower() != "true":
        raise NotificationsDisabled("NOTIFICATIONS_ENABLED is false (Phase 1).")


CHANNELS = {
    "telegram": {"env": ["TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID"], "limit": "~1 msg/s per chat"},
    "discord": {"env": ["DISCORD_WEBHOOK_URL"], "limit": "per-webhook route limits"},
    "resend": {"env": ["RESEND_API_KEY", "EMAIL_FROM"], "limit": "100/day, 3,000/month"},
    "mailersend": {"env": ["MAILERSEND_API_KEY", "EMAIL_FROM"], "limit": "500/month, 100/day"},
    "gmail": {"env": ["GOOGLE_OAUTH_CLIENT_ID", "GOOGLE_OAUTH_CLIENT_SECRET"], "scope": "gmail.send"},
}


def send_telegram(text: str) -> int:
    _guard()
    url = f"https://api.telegram.org/bot{env('TELEGRAM_BOT_TOKEN')}/sendMessage"
    return httpx.post(url, json={"chat_id": env("TELEGRAM_CHAT_ID"), "text": text}, timeout=15).status_code


def send_discord(text: str) -> int:
    _guard()
    return httpx.post(env("DISCORD_WEBHOOK_URL") or "", json={"content": text}, timeout=15).status_code


def send_resend(to: str, subject: str, html: str) -> int:
    _guard()
    return httpx.post(
        "https://api.resend.com/emails",
        timeout=15,
        headers={"Authorization": f"Bearer {env('RESEND_API_KEY')}"},
        json={"from": env("EMAIL_FROM"), "to": [to], "subject": subject, "html": html},
    ).status_code


def send_mailersend(to: str, subject: str, html: str) -> int:
    _guard()
    return httpx.post(
        "https://api.mailersend.com/v1/email",
        timeout=15,
        headers={"Authorization": f"Bearer {env('MAILERSEND_API_KEY')}"},
        json={"from": {"email": env("EMAIL_FROM")}, "to": [{"email": to}], "subject": subject, "html": html},
    ).status_code


def check() -> list[CheckResult]:
    out = []
    for name, spec in CHANNELS.items():
        has = all(env(v) for v in spec["env"])
        out.append(
            CheckResult(
                name.capitalize(),
                "skipped" if has else "waiting_for_credentials",
                "template only - sending disabled in Phase 1",
            )
        )
    return out
