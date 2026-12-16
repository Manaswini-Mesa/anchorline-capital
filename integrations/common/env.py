"""Load .env once and read variables without ever printing their values."""

import os
from pathlib import Path

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / ".env", override=False)


def env(name: str, default: str | None = None) -> str | None:
    v = os.getenv(name, default)
    return v.strip() if isinstance(v, str) and v.strip() else default


def require(name: str) -> str:
    v = env(name)
    if not v:
        raise MissingCredential(name)
    return v


def mask(value: str | None) -> str:
    """For display only: shows that a value exists, never the value."""
    return "<set>" if value else "<missing>"


class MissingCredential(RuntimeError):
    def __init__(self, name: str):
        super().__init__(f"Environment variable {name} is not set (add it to .env)")
        self.name = name
