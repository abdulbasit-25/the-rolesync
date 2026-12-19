from collections import defaultdict, deque
from time import monotonic

from fastapi import Request
from starlette.responses import JSONResponse


attempts = defaultdict(deque)


async def auth_rate_limit(request: Request, call_next):
    if request.url.path.startswith("/api/auth/") and request.method == "POST":
        now = monotonic()
        key = request.client.host if request.client else "unknown"
        times = attempts[key]
        while times and times[0] < now - 60:
            times.popleft()
        if len(times) >= 10:
            return JSONResponse(
                {"detail": "Too many authentication attempts. Try again later."},
                status_code=429,
            )
        times.append(now)
    return await call_next(request)
