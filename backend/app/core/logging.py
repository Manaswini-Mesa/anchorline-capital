"""Logging with automatic secret redaction; plain text or structured JSON (structlog)."""

import logging
import logging.config
import re
from pathlib import Path

from .config import ROOT_DIR

_MASK = "***REDACTED***"
_RULES = [
    (
        re.compile(
            r"(?i)\b(api[_-]?key|apikey|api_token|token|secret|password|authorization|userid|registrationkey)"
            r"(\"?\s*[:=]\s*\"?)(?:Bearer\s+)?[^\s\"&,]+"
        ),
        r"\1\2" + _MASK,
    ),
    (re.compile(r"(?i)(postgres(?:ql)?(?:\+\w+)?://[^:/\s]+:)[^@\s]+(@)"), r"\1" + _MASK + r"\2"),
    (re.compile(r"(?i)(Bearer\s+)[A-Za-z0-9._\-]+"), r"\1" + _MASK),
    (re.compile(r"(api\.telegram\.org/bot)[^/\s]+"), r"\1" + _MASK),
    (re.compile(r"(discord(?:app)?\.com/api/webhooks/\d+/)[^\s/]+"), r"\1" + _MASK),
]


def redact(text: str) -> str:
    for pattern, repl in _RULES:
        text = pattern.sub(repl, text)
    return text


class RedactSecretsFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.msg, record.args = redact(record.getMessage()), ()
        return True


def setup_logging(level: str = "INFO", json_logs: bool = False) -> None:
    log_dir = Path(ROOT_DIR) / "logs"
    log_dir.mkdir(exist_ok=True)
    fmt = {"format": "%(asctime)s %(levelname)-7s %(name)s: %(message)s"}
    if json_logs:
        import structlog

        fmt = {
            "()": structlog.stdlib.ProcessorFormatter,
            "processor": structlog.processors.JSONRenderer(),
            "foreign_pre_chain": [
                structlog.processors.TimeStamper(fmt="iso"),
                structlog.stdlib.add_log_level,
            ],
        }
    logging.config.dictConfig(
        {
            "version": 1,
            "disable_existing_loggers": False,
            "filters": {"redact": {"()": RedactSecretsFilter}},
            "formatters": {"std": fmt},
            "handlers": {
                "console": {"class": "logging.StreamHandler", "formatter": "std", "filters": ["redact"]},
                "file": {
                    "class": "logging.handlers.RotatingFileHandler",
                    "filename": str(log_dir / "anchorline.log"),
                    "maxBytes": 5_000_000,
                    "backupCount": 3,
                    "encoding": "utf-8",
                    "formatter": "std",
                    "filters": ["redact"],
                },
            },
            "root": {"level": level, "handlers": ["console", "file"]},
        }
    )
