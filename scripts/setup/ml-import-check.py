"""Check that each AI/ML library actually loads on this PC (Smart App Control can block
unsigned compiled files). Downloads nothing. Run:  .venv\\Scripts\\python scripts\\setup\\ml-import-check.py"""

import importlib
import warnings

warnings.filterwarnings("ignore")
MODULES = [
    "torch",
    "transformers",
    "spacy",
    "sklearn",
    "statsmodels.api",
    "xgboost",
    "lightgbm",
    "mlflow",
    "ollama",
    "safetensors",
]
for m in MODULES:
    try:
        mod = importlib.import_module(m)
        print(f"OK      {m:<16}{getattr(mod, '__version__', '')}")
    except Exception as e:  # noqa: BLE001
        print(f"BLOCKED {m:<16}{type(e).__name__}: {str(e).splitlines()[0][:110]}")
try:
    import spacy

    spacy.load("en_core_web_sm")
    print("OK      en_core_web_sm  (spaCy English model)")
except Exception as e:  # noqa: BLE001
    print(f"FAIL    en_core_web_sm  {type(e).__name__}: {str(e)[:100]}")
