from datetime import datetime, timedelta, timezone
from typing import Any

import bcrypt
import jwt

from .config import settings


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(rounds=12)).decode()


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode(), password_hash.encode())
    except (ValueError, TypeError):
        return False


def create_session(user_id: str, role: str) -> str:
    if not settings.session_secret:
        raise RuntimeError("SESSION_SECRET is required")
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "role": role,
        "iat": now,
        "exp": now + timedelta(days=settings.session_days),
    }
    return jwt.encode(payload, settings.session_secret, algorithm="HS256")


def decode_session(token: str) -> dict[str, Any]:
    if not settings.session_secret:
        raise RuntimeError("SESSION_SECRET is required")
    return jwt.decode(token, settings.session_secret, algorithms=["HS256"])

