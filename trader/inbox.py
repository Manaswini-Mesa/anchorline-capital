"""Email: send the daily report (Gmail SMTP) and read rule changes (Gmail IMAP).

Only mail from REPORT_TO that passes SPF or DKIM is acted on. Changes can only TIGHTEN the
committee limits; anything looser or unrecognised is logged and flagged in the next report.
Email never places a trade directly."""

from __future__ import annotations

import email
import email.header
import imaplib
import os
import re
import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from email.utils import parseaddr

from trader.config import REPORT_TO, Rules, load_json, save_json


def configured() -> bool:
    return bool(os.getenv("EMAIL_FROM") and os.getenv("GMAIL_APP_PASSWORD"))


def send(subject: str, body_text: str, body_html: str | None = None, to: str = REPORT_TO) -> str:
    if not configured():
        return "NOT_CONFIGURED"
    msg = EmailMessage()
    msg["From"], msg["To"], msg["Subject"] = os.environ["EMAIL_FROM"], to, subject
    # Owner gets a blind copy (REPORT_BCC, default: the sending account). smtplib delivers Bcc
    # recipients and strips the header, so the squad never sees it.
    bcc = os.getenv("REPORT_BCC") or os.environ["EMAIL_FROM"]
    if bcc and bcc.lower() != to.lower():
        msg["Bcc"] = bcc
    msg.set_content(body_text)
    if body_html:
        msg.add_alternative(body_html, subtype="html")
    with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=30) as s:
        s.login(os.environ["EMAIL_FROM"], os.environ["GMAIL_APP_PASSWORD"])
        s.send_message(msg)
    return "SENT"


def parse_instructions(text: str, rules: Rules) -> tuple[list[str], list[str]]:
    """Apply recognised tightening instructions to `rules`. Returns (applied, flagged)."""
    t = " ".join(text.split())
    applied, flagged = [], []

    m = re.search(r"(?:max(?:imum)?|no (?:single )?stock|cap|limit)[^.%]{0,60}?(\d+(?:\.\d+)?)\s*%", t, re.I)
    if m and re.search(r"position|stock|allocation|exposure|portfolio", t, re.I):
        v = float(m.group(1))
        if v <= rules.max_position_pct:
            rules.max_position_pct = v
            applied.append(f"max position set to {v}% of portfolio")
        else:
            flagged.append(f"asked to raise max position to {v}% (above current {rules.max_position_pct}%)")

    m = re.search(r"(?:hold|holding)[^.]{0,40}?(\d+)\s*(?:trading\s*)?days?", t, re.I)
    if m:
        v = int(m.group(1))
        if v <= rules.max_hold_days:
            rules.max_hold_days = v
            applied.append(f"max holding period set to {v} trading day(s)")
        else:
            flagged.append(
                f"asked to extend holding period to {v} days (above current {rules.max_hold_days})"
            )

    m = re.search(
        r"(?:at least|minimum(?: of)?|keep)\s*(\d+(?:\.\d+)?)\s*%\s*(?:of the portfolio\s*)?(?:in\s*)?cash",
        t,
        re.I,
    )
    if m:
        v = float(m.group(1))
        if v >= rules.min_cash_pct:
            rules.min_cash_pct = v
            applied.append(f"minimum cash set to {v}% of portfolio")
        else:
            flagged.append(f"asked to lower minimum cash to {v}%")

    m = re.search(
        r"(?:max(?:imum)?|no more than|at most)\s*(\d+)\s*(?:new\s*)?(?:trades?|positions?|buys?)\s*(?:per|a|each)\s*day",
        t,
        re.I,
    )
    if m:
        v = int(m.group(1))
        if v <= rules.max_new_trades_per_day:
            rules.max_new_trades_per_day = v
            applied.append(f"max new trades per day set to {v}")
        else:
            flagged.append(f"asked to raise daily trade limit to {v}")

    verbs = r"(?i:do not|don't|dont|stop|no longer|avoid)\s+(?i:buy(?:ing)?|trad(?:e|ing)|hold(?:ing)?)"
    for m in re.finditer(verbs + r"\s+(?i:shares of\s+|in\s+)?\$?([A-Z]{1,5})\b", text):
        sym = m.group(1).upper()
        if sym not in rules.blocked_symbols:
            rules.blocked_symbols.append(sym)
            applied.append(f"blocked symbol {sym}")

    if re.search(r"\b(pause|halt|suspend|stop all)\b[^.]{0,20}\btrading\b", t, re.I):
        rules.paused = True
        applied.append("trading paused")
    elif re.search(r"\b(resume|restart|unpause)\b[^.]{0,20}\btrading\b", t, re.I):
        flagged.append("asked to resume trading (needs owner approval)")

    if not applied and not flagged:
        flagged.append("no recognised instruction")
    return applied, flagged


def _authenticated(msg: email.message.Message, domain: str) -> bool:
    ar = " ".join(msg.get_all("Authentication-Results", []) or []).lower()
    return ("spf=pass" in ar or "dkim=pass" in ar) and domain.lower() in ar


def _body(msg: email.message.Message) -> str:
    if msg.is_multipart():
        for part in msg.walk():
            if part.get_content_type() == "text/plain":
                return part.get_payload(decode=True).decode(part.get_content_charset() or "utf-8", "replace")
        return ""
    return msg.get_payload(decode=True).decode(msg.get_content_charset() or "utf-8", "replace")


def process_inbox(rules: Rules) -> list[dict]:
    """Read unread mail; apply rule changes from REPORT_TO; log everything else."""
    if not configured():
        return []
    log = load_json("inbox_log.json", [])
    events = []
    domain = REPORT_TO.split("@")[1]
    with imaplib.IMAP4_SSL("imap.gmail.com", 993) as m:
        m.login(os.environ["EMAIL_FROM"], os.environ["GMAIL_APP_PASSWORD"])
        m.select("INBOX")
        _, ids = m.search(None, "UNSEEN")
        for i in ids[0].split()[-50:]:
            _, data = m.fetch(i, "(RFC822)")
            msg = email.message_from_bytes(data[0][1])
            sender = parseaddr(msg.get("From", ""))[1].lower()
            subject = str(email.header.make_header(email.header.decode_header(msg.get("Subject", ""))))
            ev = {
                "received_at": datetime.now(timezone.utc).isoformat(),
                "from": sender,
                "subject": subject[:200],
            }
            if sender == REPORT_TO and _authenticated(msg, domain):
                applied, flagged = parse_instructions(f"{subject}. {_body(msg)}", rules)
                ev.update(action="rule_change", applied=applied, flagged=flagged)
            elif sender == REPORT_TO:
                ev.update(action="ignored", flagged=["sender authentication (SPF/DKIM) failed"])
            else:
                ev.update(action="ignored", flagged=["not from the pilot address"])
            events.append(ev)
    if events:
        save_json("inbox_log.json", (log + events)[-300:])
    return events
