"""Uniform result object for connection tests."""

from dataclasses import dataclass


@dataclass
class CheckResult:
    name: str
    status: str  # ok | waiting_for_credentials | failed | skipped
    detail: str = ""

    def line(self) -> str:
        icon = {
            "ok": "[ OK ]",
            "waiting_for_credentials": "[WAIT]",
            "failed": "[FAIL]",
            "skipped": "[SKIP]",
        }.get(self.status, "[ ?? ]")
        return f"{icon} {self.name:<16} {self.detail}"
