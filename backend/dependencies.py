from fastapi import Cookie, Depends, HTTPException, status
from jwt import InvalidTokenError
from .database import db
from .security import decode_session


async def current_user(session: str | None = Cookie(default=None)):
    if not session:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Authentication required")
    try:
        payload = decode_session(session)
    except InvalidTokenError:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid session")
    user = await db().users.find_one({"_id": payload["sub"]})
    if not user or user.get("accountStatus") != "active":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account unavailable")
    return user


def require_role(*roles: str):
    async def guard(user=Depends(current_user)):
        if user["role"] not in roles:
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Insufficient permissions")
        return user
    return guard
