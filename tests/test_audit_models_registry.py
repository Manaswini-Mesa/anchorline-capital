import json
import subprocess
import sys
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.audit import audit_event, verify_chain
from models.schemas import SentimentResult
from models.sentiment import classify, rules_sentiment

ROOT = Path(__file__).resolve().parents[1]


def test_audit_chain_detects_tampering(tmp_path):
    f = tmp_path / "a.jsonl"
    audit_event("system", "config_change", "x", {"api_key": "SECRET1"}, path=f)
    audit_event("system", "config_change", "y", path=f)
    assert verify_chain(f) == (True, None)
    assert "SECRET1" not in f.read_text()
    lines = f.read_text().splitlines()
    first = json.loads(lines[0])
    first["subject"] = "tampered"
    f.write_text(json.dumps(first, sort_keys=True) + "\n" + lines[1] + "\n")
    assert verify_chain(f)[0] is False


def test_rules_sentiment_and_fallback_chain():
    assert rules_sentiment("Company beats estimates, record profit").label == "positive"
    res = classify("Shares plunge after weak results")  # FinBERT/Ollama absent -> rules
    assert res.label == "negative"


def test_schema_rejects_invalid_model_output():
    with pytest.raises(ValidationError):
        SentimentResult(label="bullish", score=2.0, model_id="x")


def test_eval_harness_runs():
    from models.eval.evaluate_sentiment import evaluate

    m = evaluate(str(ROOT / "models" / "eval" / "sample_labels.csv"), "rules")
    assert m["n"] == 6 and 0 <= m["accuracy"] <= 1


def test_registry_builds_and_statuses_valid():
    out = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "build_registry.py")],
        capture_output=True,
        text=True,
        check=True,
    )
    assert "integrations" in out.stdout
    data = json.loads((ROOT / "docs" / "integration_registry.json").read_text())
    ids = {i["id"] for i in data["integrations"]}
    assert {"sec_edgar", "alpaca", "fred", "finnhub", "gdelt", "supabase"} <= ids
    assert next(i for i in data["integrations"] if i["id"] == "finnhub")["setup_status"] == "RESTRICTED"
