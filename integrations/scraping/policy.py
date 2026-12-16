"""Source policy gate: allowlist, terms-review flag, robots.txt, and hard stops on
paywalls / logins / CAPTCHAs / access controls (never bypassed)."""

from __future__ import annotations

import urllib.robotparser
from dataclasses import dataclass, field
from pathlib import Path
from urllib.parse import urlsplit

import yaml

ROOT = Path(__file__).resolve().parents[2]
ALLOWLIST = ROOT / "configs" / "scraper_allowlist.yaml"

BLOCK_STATUSES = {401, 402, 403, 407, 451}
BLOCK_MARKERS = (
    "captcha",
    "g-recaptcha",
    "hcaptcha",
    "cf-challenge",
    "subscribe to continue",
    "paywall",
    "please log in",
    "sign in to continue",
)


class PolicyViolation(RuntimeError):
    pass


@dataclass
class SourcePolicy:
    defaults: dict = field(default_factory=dict)
    sources: dict[str, dict] = field(default_factory=dict)
    _robots: dict[str, urllib.robotparser.RobotFileParser] = field(default_factory=dict)

    @classmethod
    def load(cls, path: Path = ALLOWLIST) -> SourcePolicy:
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
        return cls(
            defaults=data.get("defaults", {}),
            sources={s["domain"].lower(): s for s in data.get("sources", [])},
        )

    def source_for(self, url: str) -> dict:
        host = (urlsplit(url).hostname or "").lower()
        src = self.sources.get(host)
        if not src:
            raise PolicyViolation(f"{host} is not on the allowlist")
        if src.get("status") != "approved" or not src.get("terms_reviewed"):
            raise PolicyViolation(
                f"{host} is not approved (status={src.get('status')}, terms_reviewed={src.get('terms_reviewed')})"
            )
        return src

    def setting(self, src: dict, key: str):
        return src.get(key, self.defaults.get(key))

    def robots_allows(self, url: str, robots_txt: str | None) -> bool:
        parts = urlsplit(url)
        base = f"{parts.scheme}://{parts.netloc}"
        if base not in self._robots:
            rp = urllib.robotparser.RobotFileParser()
            rp.parse((robots_txt or "").splitlines())
            self._robots[base] = rp
        return self._robots[base].can_fetch(self.defaults.get("user_agent", "*"), url)


def looks_access_controlled(status: int, body: str | None) -> bool:
    if status in BLOCK_STATUSES:
        return True
    low = (body or "")[:20000].lower()
    return any(m in low for m in BLOCK_MARKERS)
