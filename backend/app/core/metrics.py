"""Prometheus metrics: API quota usage, data freshness, worker heartbeats, DB health."""

from prometheus_client import Counter, Gauge, Histogram

API_CALLS = Counter("anchorline_api_calls_total", "External API calls", ["source", "status"])
API_QUOTA_REMAINING = Gauge(
    "anchorline_api_quota_remaining", "Remaining quota where known", ["source", "window"]
)
DATA_FRESHNESS_SECONDS = Gauge("anchorline_data_age_seconds", "Age of newest record per dataset", ["dataset"])
WORKER_HEARTBEAT = Gauge("anchorline_worker_heartbeat_timestamp", "Last heartbeat (unix ts)", ["job"])
JOB_FAILURES = Counter("anchorline_job_failures_total", "Failed job runs", ["job"])
DB_UP = Gauge("anchorline_db_up", "1 if last DB ping succeeded")
REQUEST_LATENCY = Histogram("anchorline_http_request_seconds", "Backend request latency", ["path"])
