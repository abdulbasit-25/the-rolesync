from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import db
from ..dependencies import require_role

router = APIRouter(prefix="/api/resumes", tags=["resumes"])


@router.put("")
async def save_resume(
    file_name: str,
    extracted_text: str,
    user=Depends(require_role("job_seeker")),
):
    if not extracted_text.strip():
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Résumé text is required")
    resume = {
        "fileName": file_name,
        "fileUrl": "",
        "extractedText": extracted_text,
        "uploadedAt": datetime.now(timezone.utc),
    }
    result = await db().job_seeker_profiles.update_one(
        {"userId": user["_id"]},
        {"$set": {"resume": resume, "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return {"ok": True}


@router.get("")
async def get_resume(user=Depends(require_role("job_seeker"))):
    profile = await db().job_seeker_profiles.find_one({"userId": user["_id"]})
    if not profile or not profile.get("resume"):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Résumé not found")
    return profile["resume"]
