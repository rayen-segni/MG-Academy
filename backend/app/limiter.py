import time
import threading
from collections import defaultdict

class LoginRateLimiter:
    def __init__(self, limit: int = 10, window_seconds: int = 300):
        self.limit = limit
        self.window_seconds = window_seconds
        # Maps client IP -> list of timestamps of login attempts
        self.attempts = defaultdict(list)
        self.lock = threading.Lock()

    def check_rate_limit(self, ip: str) -> tuple[bool, int]:
        """
        Check if the IP is allowed to make a login attempt.
        Returns:
            (is_allowed, seconds_to_wait)
        """
        now = time.time()
        with self.lock:
            # Filter out timestamps older than the sliding window
            self.attempts[ip] = [t for t in self.attempts[ip] if now - t < self.window_seconds]
            
            if len(self.attempts[ip]) >= self.limit:
                # Calculate time left for the oldest attempt in the window to expire
                oldest_attempt = self.attempts[ip][0]
                wait_time = int(self.window_seconds - (now - oldest_attempt))
                return False, max(wait_time, 1)
            
            self.attempts[ip].append(now)
            return True, 0

    def reset_attempts(self, ip: str):
        """
        Reset the attempts history for the given IP (e.g. after a successful login).
        """
        with self.lock:
            if ip in self.attempts:
                del self.attempts[ip]

# Global instance: 10 attempts per 5 minutes (300 seconds)
limiter = LoginRateLimiter(limit=10, window_seconds=300)
