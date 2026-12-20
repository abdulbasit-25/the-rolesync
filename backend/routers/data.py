from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError

from ..database import db
from ..dependencies import require_role
from ..schemas import ApplicationUpdate

router = APIRouter(tags=["personal data"])


@router.post("/api/saved-jobs")
async def save_job(job_id: str, user=Depends(require_role("job_seeker"))):
    now = datetime.now(timezone.utc)
    await db().saved_jobs.update_one(
        {"userId": user["_id"], "jobId": job_id},
        {"$setOnInsert": {"_id": uuid4().hex, "savedAt": now}},
        upsert=True,
    )
    return {"ok": True}


@router.get("/api/saved-jobs")
async def saved_jobs(user=Depends(require_role("job_seeker"))):
    return {"jobs": [x async for x in db().saved_jobs.find({"userId": user["_id"]})]}


@router.delete("/api/saved-jobs/{job_id}")
async def unsave_job(job_id: str, user=Depends(require_role("job_seeker"))):
    await db().saved_jobs.delete_one({"userId": user["_id"], "jobId": job_id})
    return {"ok": True}


@router.post("/api/saved-jobs/import")
async def import_saved_jobs(items: list[dict], user=Depends(require_role("job_seeker"))):
    now = datetime.now(timezone.utc)
    for item in items:
        job_id = item.get("job", {}).get("id")
        if not job_id:
            continue
        await db().saved_jobs.update_one(
            {"userId": user["_id"], "jobId": str(job_id)},
            {"$setOnInsert": {"_id": uuid4().hex, "savedAt": now}},
            upsert=True,
        )
    return {"ok": True}


@router.post("/api/applications")
async def apply(job_id: str, recruiter_id: str = "", cover_letter: str = "",
                profile_id: str = "", resume_version_id: str = "",
                compatibility_score: float | None = None,
                user=Depends(require_role("job_seeker"))):
    if profile_id:
        profile = await db().career_profiles.find_one(
            {"_id": profile_id, "userId": user["_id"]}
        )
        if not profile:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Career profile not found")
        if resume_version_id:
            resume = await db().resume_versions.find_one(
                {
                    "_id": resume_version_id,
                    "profileId": profile_id,
                    "userId": user["_id"],
                }
            )
            if not resume:
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Resume version not found")
    job = await db().jobs.find_one({
        "_id": job_id,
        "source": "recruiter",
        "status": "published",
    })
    if not job:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Recruiter job not found")
    recruiter_id = job.get("recruiterId", recruiter_id)
    if not recruiter_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Recruiter is required")
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex, "userId": user["_id"], "jobId": job_id,
        "profileId": profile_id or None,
        "recruiterId": recruiter_id, "status": "applied",
        "applicationSource": "platform",
        "resumeVersionId": resume_version_id or None,
        "compatibilityScore": compatibility_score,
        "statusHistory": [{
            "status": "applied",
            "changedAt": now,
            "source": "user",
        }],
        "coverLetter": cover_letter, "notes": "", "appliedAt": now,
        "updatedAt": now,
    }
    try:
        await db().applications.insert_one(record)
    except DuplicateKeyError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Application already exists")
    return {"id": record["_id"]}


@router.get("/api/applications")
async def applications(user=Depends(require_role("job_seeker"))):
    d = db()
    public_applications = []
    cursor = d.applications.find({"userId": user["_id"]}).sort("appliedAt", -1)
    async for item in cursor:
        item["id"] = str(item.pop("_id"))
        job = await d.jobs.find_one({"_id": item.get("jobId")})
        if job:
            job["id"] = str(job.pop("_id"))
            job.pop("recruiterId", None)
        item["job"] = job
        public_applications.append(item)
    return {"applications": public_applications}


@router.put("/api/applications/{application_id}")
async def update_application(application_id: str, payload: ApplicationUpdate,
                             user=Depends(require_role("job_seeker"))):
    application = await db().applications.find_one(
        {"_id": application_id, "userId": user["_id"]}
    )
    if not application:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    if application.get("status") in ("hired", "accepted", "rejected", "withdrawn"):
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "This application cannot be withdrawn",
        )
    history = application.get("statusHistory", [])
    history.append({
        "status": payload.status,
        "changedAt": datetime.now(timezone.utc),
        "source": "user",
    })
    result = await db().applications.update_one(
        {"_id": application_id, "userId": user["_id"]},
        {"$set": {"status": payload.status, "notes": payload.notes,
                  "statusHistory": history,
                  "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    return {"ok": True}


@router.get("/api/notifications")
async def notifications(user=Depends(require_role("job_seeker", "recruiter", "admin"))):
    return {"notifications": [
        x async for x in db().notifications.find({"userId": user["_id"]}).sort("createdAt", -1).limit(50)
    ]}
