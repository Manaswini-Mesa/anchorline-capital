# models/
Code for local AI/NLP. Weights are NOT in git (`models/weights/` is ignored except the manifest).
- `configs/models.yaml` - model ids, revisions, fallback chain (FinBERT -> Ollama -> rules)
- `download.py` - explicit download + SHA-256 manifest (`verify()`), never automatic
- `sentiment.py` - inference with fallback and inference logging
- `schemas.py` - strict JSON contracts for every model output
- `prompts/` - versioned prompt templates
- `eval/` - evaluation harness (MLflow logging if installed)
