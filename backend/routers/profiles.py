from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import db
from ..dependencies import current_user, require_role
from ..schemas import ProfileUpdate

router = APIRouter(prefix="/api/users", tags=["users"])


@router.get("/me")
async def me(user=Depends(current_user)):
    profile = await db().job_seeker_profiles.find_one({"userId": user["_id"]})
    return {"user": {"id": user["_id"], "name": user["name"], "role": user["role"]},
            "profile": profile}


@router.put("/me/profile")
async def update_profile(payload: ProfileUpdate, user=Depends(require_role("job_seeker"))):
    now = datetime.now(timezone.utc)
    update = {"$set": {**payload.dict(exclude_none=True), "updatedAt": now}}
    result = await db().job_seeker_profiles.update_one({"userId": user["_id"]}, update)
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return {"ok": True}

