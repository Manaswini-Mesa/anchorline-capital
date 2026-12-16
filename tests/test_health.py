from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_ok():
    r = client.get("/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_config_returns_booleans_only():
    r = client.get("/health/config")
    assert all(isinstance(v, bool) for v in r.json()["configured"].values())


def test_db_endpoint_without_credentials_is_graceful():
    assert client.get("/health/db").json()["database"] in {"ok", "unavailable"}


def test_metrics_endpoint():
    r = client.get("/metrics")
    assert r.status_code == 200 and "anchorline_db_up" in r.text
