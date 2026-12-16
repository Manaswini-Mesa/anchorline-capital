"""Live checks - excluded by default. Run on your PC:  pytest -m live"""

import pytest

from integrations import catalog


@pytest.mark.live
@pytest.mark.parametrize("conn", [catalog.TREASURY, catalog.GDELT, catalog.CFTC])
def test_no_key_sources_reachable(conn):
    assert conn.check().status == "ok"
