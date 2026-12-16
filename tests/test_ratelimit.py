import time

from integrations.common.ratelimit import RateLimiter


def test_min_interval_enforced():
    rl = RateLimiter(calls=100, period=1, min_interval=0.2)
    t = time.monotonic()
    for _ in range(3):
        rl.wait()
    assert time.monotonic() - t >= 0.39


def test_window_cap():
    rl = RateLimiter(calls=2, period=0.5)
    t = time.monotonic()
    for _ in range(3):
        rl.wait()
    assert time.monotonic() - t >= 0.45
