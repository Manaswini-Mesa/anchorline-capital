"""Thread-safe rate limiter: at most `calls` per `period` seconds, with an
optional minimum spacing between calls."""

import threading
import time
from collections import deque


class RateLimiter:
    def __init__(self, calls: int, period: float, min_interval: float = 0.0):
        self.calls, self.period, self.min_interval = calls, period, min_interval
        self._stamps: deque[float] = deque()
        self._lock = threading.Lock()

    def wait(self) -> float:
        """Block until a call is allowed. Returns seconds waited."""
        waited = 0.0
        with self._lock:
            while True:
                now = time.monotonic()
                while self._stamps and now - self._stamps[0] >= self.period:
                    self._stamps.popleft()
                gap = (now - self._stamps[-1]) if self._stamps else float("inf")
                need = 0.0
                if len(self._stamps) >= self.calls:
                    need = self.period - (now - self._stamps[0])
                if gap < self.min_interval:
                    need = max(need, self.min_interval - gap)
                if need <= 0:
                    self._stamps.append(now)
                    return waited
                time.sleep(need)
                waited += need
