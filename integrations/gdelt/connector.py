"""GDELT - implementation in integrations/catalog.py (GDELT). Free, commercial use
permitted with citation + link to gdeltproject.org."""

from integrations.catalog import GDELT

CONFIG = {"name": "gdelt", "base_url": GDELT.base_url, "rate_limit": {"min_interval_s": 5}}
check = GDELT.check
