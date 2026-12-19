from fastapi import Cookie, Depends, HTTPException, status
import logging
from jwt import InvalidTokenError
from .database import db
from .security import decode_session

logger = logging.getLogger(__name__)


async def current_user(session: str | None = Cookie(default=None)):
    if not session:
        logger.info("Session validation failed: cookie missing")
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Authentication required")
    try:
        payload = decode_session(session)
    except InvalidTokenError:
        logger.warning("Session validation failed: invalid token")
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid session")
    subject = payload.get("sub")
    if not subject:
        logger.warning("Session validation failed: subject missing")
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid session")
    logger.info("Session token decoded", extra={"subject": subject})
    user = await db().users.find_one({"_id": subject})
    logger.info(
        "Authenticated user lookup completed",
        extra={"found": bool(user), "role": user.get("role") if user else None},
    )
    if not user or user.get("accountStatus") != "active":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account unavailable")
    return user


def require_role(*roles: str):
    async def guard(user=Depends(current_user)):
        if user["role"] not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient permissions")
        return user
    return guard
