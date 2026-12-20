from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import db
from ..dependencies import require_role

router = APIRouter(prefix="/api/recruiters", tags=["recruiters"])


@router.get("/me")
async def recruiter_profile(user=Depends(require_role("recruiter"))):
    profile = await db().recruiter_profiles.find_one({"userId": user["_id"]})
    if not profile:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return profile


@router.put("/me")
async def update_recruiter_profile(
    company_name: str | None = None,
    company_website: str | None = None,
    company_description: str | None = None,
    user=Depends(require_role("recruiter")),
):
    updates = {
        key: value for key, value in {
            "companyName": company_name,
            "companyWebsite": company_website,
            "companyDescription": company_description,
        }.items() if value is not None
    }
    updates["updatedAt"] = datetime.now(timezone.utc)
    result = await db().recruiter_profiles.update_one(
        {"userId": user["_id"]}, {"$set": updates}
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not found")
    return {"ok": True}


@router.get("/me/jobs")
async def recruiter_jobs(user=Depends(require_role("recruiter"))):
    jobs = db().jobs.find({"recruiterId": user["_id"], "source": "recruiter"})
    public_jobs = []
    async for job in jobs:
        job["id"] = str(job.pop("_id"))
        job["applicationCount"] = await db().applications.count_documents({
            "recruiterId": user["_id"],
            "jobId": job["id"],
        })
        job.pop("recruiterId", None)
        public_jobs.append(job)
    return {"jobs": public_jobs}


@router.get("/me/applications")
async def recruiter_applications(user=Depends(require_role("recruiter"))):
    applications = db().applications.find({"recruiterId": user["_id"]})
    public_applications = []
    async for application in applications:
        application["id"] = str(application.pop("_id"))
        applicant = await db().users.find_one(
            {"_id": application["userId"]},
            {"passwordHash": 0},
        )
        profile = await db().job_seeker_profiles.find_one(
            {"userId": application["userId"]},
            {"_id": 0, "userId": 0},
        )
        application["applicant"] = {
            "name": applicant.get("name", "") if applicant else "",
            "email": applicant.get("email", "") if applicant else "",
            "profile": profile or {},
        }
        public_applications.append(application)
    return {"applications": public_applications}


@router.put("/me/applications/{application_id}")
async def review_application(
    application_id: str,
    status_value: str,
    notes: str = "",
    user=Depends(require_role("recruiter")),
):
    allowed = {
        "planning", "applied", "under_review", "shortlisted", "interview",
        "rejected", "accepted", "withdrawn", "offer",
    }
    if status_value not in allowed:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid status")
    application = await db().applications.find_one(
        {"_id": application_id, "recruiterId": user["_id"]}
    )
    if not application:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    history = application.get("statusHistory", [])
    history.append({
        "status": status_value,
        "changedAt": datetime.now(timezone.utc),
        "source": "recruiter",
    })
    result = await db().applications.update_one(
        {"_id": application_id, "recruiterId": user["_id"]},
        {"$set": {
            "status": status_value,
            "recruiterNotes": notes,
            "statusHistory": history,
            "updatedAt": datetime.now(timezone.utc),
        }},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    return {"ok": True}
