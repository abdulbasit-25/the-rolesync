from datetime import datetime, timezone
import logging
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import db
from ..dependencies import require_role

router = APIRouter(prefix="/api/admin", tags=["admin"])
logger = logging.getLogger(__name__)


async def audit(admin, action, target_type, target_id, details):
    await db().admin_logs.insert_one({
        "_id": uuid4().hex,
        "adminId": admin["_id"], "action": action,
        "targetType": target_type, "targetId": target_id,
        "details": details, "createdAt": datetime.now(timezone.utc),
    })


@router.get("/dashboard")
async def dashboard(admin=Depends(require_role("admin"))):
    logger.info("Admin dashboard request received", extra={"admin_id": admin["_id"]})
    d = db()
    return {
        "users": await d.users.count_documents({"role": "job_seeker"}),
        "recruiters": await d.users.count_documents({"role": "recruiter"}),
        "publishedJobs": await d.jobs.count_documents({"status": "published"}),
        "applications": await d.applications.count_documents({}),
    }


@router.post("/users/{user_id}/status")
async def set_user_status(user_id: str, account_status: str,
                          admin=Depends(require_role("admin"))):
    if account_status not in ("active", "suspended"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid status")
    result = await db().users.update_one(
        {"_id": user_id, "role": {"$ne": "admin"}},
        {"$set": {"accountStatus": account_status, "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    await audit(admin, "set_user_status", "user", user_id, {"status": account_status})
    return {"ok": True}


@router.get("/users")
async def users(limit: int = 100, admin=Depends(require_role("admin"))):
    logger.info("Admin users request received", extra={"admin_id": admin["_id"]})
    cursor = db().users.find(
        {"role": {"$ne": "admin"}},
        {"passwordHash": 0},
    ).sort("createdAt", -1).limit(limit)
    public_users = []
    async for item in cursor:
        item["id"] = str(item.pop("_id"))
        if item.get("role") == "recruiter":
            profile = await db().recruiter_profiles.find_one(
                {"userId": item["id"]},
                {"_id": 0, "userId": 0},
            )
            item["recruiterProfile"] = profile or {}
        public_users.append(item)
    return {"users": public_users}


@router.get("/jobs")
async def jobs(limit: int = 100, admin=Depends(require_role("admin"))):
    logger.info("Admin jobs request received", extra={"admin_id": admin["_id"]})
    cursor = db().jobs.find().sort("createdAt", -1).limit(limit)
    public_jobs = []
    async for item in cursor:
        item["id"] = str(item.pop("_id"))
        recruiter_id = item.get("recruiterId")
        if recruiter_id:
            recruiter = await db().users.find_one(
                {"_id": recruiter_id},
                {"name": 1, "email": 1},
            )
            item["recruiter"] = recruiter or {}
        public_jobs.append(item)
    return {"jobs": public_jobs}


@router.get("/applications")
async def applications(limit: int = 100, admin=Depends(require_role("admin"))):
    logger.info(
        "Admin applications request received",
        extra={"admin_id": admin["_id"]},
    )
    d = db()
    cursor = d.applications.find().sort("appliedAt", -1).limit(limit)
    public_applications = []
    async for item in cursor:
        item["id"] = str(item.pop("_id"))

        applicant = await d.users.find_one(
            {"_id": item.get("userId")},
            {"passwordHash": 0},
        )
        if applicant:
            applicant["id"] = str(applicant.pop("_id"))
        item["applicant"] = applicant

        job = await d.jobs.find_one({"_id": item.get("jobId")})
        if job:
            job["id"] = str(job.pop("_id"))
            job.pop("recruiterId", None)
        item["job"] = job

        recruiter = await d.users.find_one(
            {"_id": item.get("recruiterId")},
            {"passwordHash": 0},
        )
        if recruiter:
            recruiter["id"] = str(recruiter.pop("_id"))
        item["recruiter"] = recruiter

        public_applications.append(item)
    return {"applications": public_applications}


@router.get("/activity")
async def activity(limit: int = 100, admin=Depends(require_role("admin"))):
    cursor = db().admin_logs.find().sort("createdAt", -1).limit(limit)
    return {"activity": [item async for item in cursor]}


@router.post("/jobs/{job_id}/moderate")
async def moderate_job(job_id: str, status_value: str,
                       admin=Depends(require_role("admin"))):
    if status_value not in ("published", "rejected", "paused", "closed"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid status")
    result = await db().jobs.update_one(
        {"_id": job_id, "source": "recruiter"},
        {"$set": {"status": status_value, "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    await audit(admin, "moderate_job", "job", job_id, {"status": status_value})
    return {"ok": True}
