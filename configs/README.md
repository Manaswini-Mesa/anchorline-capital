# configs/
| File | Purpose |
|---|---|
| `integration_registry.yaml` | **Source of truth** for every provider (limits, licensing, status). Run `python scripts/build_registry.py` after editing |
| `scraper_allowlist.yaml` | Domains the fetcher may touch (none approved in Phase 1) |
| `models.yaml` | Model ids/revisions and fallback chain |
| `prometheus.yml`, `alerts.yml`, `grafana/` | Optional local monitoring (docker compose `--profile monitoring`) |
No secrets belong in this folder.
