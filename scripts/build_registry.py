"""Generate docs/integration_registry.json, docs/INTEGRATION_REGISTRY.md and
docs/FREE_TIER_AND_LICENSING_REGISTER.md from configs/integration_registry.yaml."""

import json
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "configs" / "integration_registry.yaml"
STATUSES = {
    "READY",
    "PREPARED",
    "WAITING FOR ACCOUNT",
    "WAITING FOR CREDENTIALS",
    "RESTRICTED",
    "UNAVAILABLE",
    "NOT TESTED",
}
REQUIRED = [
    "id",
    "provider",
    "category",
    "official_url",
    "docs_url",
    "registration_url",
    "auth",
    "base_url",
    "endpoints",
    "env_vars",
    "free_tier",
    "credit_card",
    "rate_limits",
    "historical_coverage",
    "commercial_use",
    "redistribution",
    "storage",
    "setup_status",
    "connection_test_status",
    "alternative",
    "known_limitations",
]


def load() -> dict:
    data = yaml.safe_load(SRC.read_text(encoding="utf-8"))
    for i in data["integrations"]:
        missing = [k for k in REQUIRED if k not in i]
        if missing:
            raise SystemExit(f"{i.get('id')}: missing fields {missing}")
        if i["setup_status"] not in STATUSES:
            raise SystemExit(f"{i['id']}: invalid status {i['setup_status']}")
        i.setdefault("last_verified", data["meta"]["last_verified"])
    return data


def md_cell(v) -> str:
    if isinstance(v, list):
        v = "; ".join(str(x) for x in v)
    return str(v).replace("|", "/").replace("\n", " ")


def main() -> None:
    data = load()
    items = data["integrations"]
    (ROOT / "docs" / "integration_registry.json").write_text(json.dumps(data, indent=2, ensure_ascii=False))

    reg = [
        "# Integration Registry",
        "",
        f"_Generated from `configs/integration_registry.yaml` - last verified "
        f"{data['meta']['last_verified']}. Do not edit by hand; run `python scripts/build_registry.py`._",
        "",
        f"> {data['meta']['sandbox_note']}",
        "",
        "| ID | Provider | Category | Status | Connection test | Auth | Env vars | Rate limits |",
        "|---|---|---|---|---|---|---|---|",
    ]
    for i in items:
        reg.append(
            "| "
            + " | ".join(
                md_cell(i[k])
                for k in (
                    "id",
                    "provider",
                    "category",
                    "setup_status",
                    "connection_test_status",
                    "auth",
                    "env_vars",
                    "rate_limits",
                )
            )
            + " |"
        )
    reg += ["", "## Details", ""]
    for i in items:
        reg += [
            f"### {i['id']} - {i['provider']}",
            f"- **Status:** {i['setup_status']}",
            f"- **Docs:** {i['docs_url']}  |  **Register:** {i['registration_url']}",
            f"- **Base URL:** `{i['base_url']}`",
            "- **Endpoints:**",
        ]
        reg += [f"  - `{e}`" for e in i["endpoints"]] or ["  - none"]
        reg += [
            f"- **Historical coverage:** {i['historical_coverage']}",
            f"- **Point-in-time:** {i.get('point_in_time', 'N/A')}  |  **Survivorship-bias-free:** "
            f"{i.get('survivorship_bias_free', 'N/A')}",
            f"- **Alternative:** {i['alternative']}",
            "- **Known limitations:**",
        ]
        reg += [f"  - {k}" for k in i["known_limitations"]] or ["  - none"]
        reg.append("")
    (ROOT / "docs" / "INTEGRATION_REGISTRY.md").write_text("\n".join(reg), encoding="utf-8")

    lic = [
        "# Free-Tier and Licensing Register",
        "",
        f"_Generated from `configs/integration_registry.yaml`. Date verified: {data['meta']['last_verified']}. "
        "Anything not confirmed from an official source is marked **UNVERIFIED** - do not assume. "
        "Free access does NOT imply commercial rights._",
        "",
        "| Provider | Free plan | Current limits | Billing needed | Credit card | Commercial use | Redistribution "
        "| Storage | Inactivity / retention | Historical limits | Fallback | Verified | Official source |",
        "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ]
    for i in items:
        lic.append(
            "| "
            + " | ".join(
                md_cell(x)
                for x in (
                    i["provider"],
                    i["free_tier"],
                    i["rate_limits"],
                    i.get("billing_activation", "UNVERIFIED"),
                    i["credit_card"],
                    i["commercial_use"],
                    i["redistribution"],
                    i["storage"],
                    i.get("inactivity", "UNVERIFIED"),
                    i["historical_coverage"],
                    i["alternative"],
                    i["last_verified"],
                    "<br>".join(i.get("sources") or ["UNVERIFIED - no official source captured"]),
                )
            )
            + " |"
        )
    lic += ["", "## Commercial licensing gaps (must be resolved before any commercial launch)", ""]
    for i in items:
        txt = (i["commercial_use"] + " " + i["redistribution"]).upper()
        if re.search(r"NOT PERMITTED|(?<!UN)RESTRICTED|UNVERIFIED|PERSONAL|NON-COMMERCIAL|PAID", txt):
            lic.append(f"- **{i['provider']}**: {i['commercial_use']}")
    (ROOT / "docs" / "FREE_TIER_AND_LICENSING_REGISTER.md").write_text("\n".join(lic), encoding="utf-8")
    counts = {}
    for i in items:
        counts[i["setup_status"]] = counts.get(i["setup_status"], 0) + 1
    print(f"{len(items)} integrations -> docs generated. Status counts: {counts}")


if __name__ == "__main__":
    main()
