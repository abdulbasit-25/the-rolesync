from datetime import datetime, timezone
import logging
import re
from uuid import uuid4

import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError, PyMongoError

from ..config import settings
from ..database import db
from ..dependencies import require_role
from ..schemas import JobCreate, JobStatusUpdate, JobUpdate

router = APIRouter(prefix="/api/jobs", tags=["jobs"])
logger = logging.getLogger(__name__)


def public_job(job):
    public = dict(job)
    public["id"] = str(public.pop("_id"))
    public.pop("recruiterId", None)
    return public


def normalize_external_job(job):
    external_id = job.get("id") or job.get("job_id") or job.get("link") or job.get("url")
    if not external_id:
        return None
    return {
        "id": f"jooble:{external_id}",
        "externalId": str(external_id),
        "source": "jooble",
        "title": job.get("title", ""),
        "company": job.get("company", ""),
        "location": job.get("location", ""),
        "description": job.get("snippet", job.get("description", "")),
        "originalUrl": job.get("link", job.get("url", "")),
        "requiredSkills": [],
    }


def build_recruiter_job(payload, user, profile, now):
    return {
        "_id": uuid4().hex,
        "source": "recruiter",
        "recruiterId": user["_id"],
        "title": payload.title,
        "company": profile["companyName"],
        "description": payload.description,
        "location": payload.location,
        "employmentType": payload.employment_type,
        "experienceLevel": payload.experience_level,
        "requiredSkills": payload.required_skills,
        "preferredSkills": payload.preferred_skills,
        "salary": payload.salary,
        "applicationUrl": str(payload.application_url) if payload.application_url else None,
        "applicationInstructions": payload.application_instructions,
        "applicationDeadline": payload.application_deadline,
        "remoteMode": payload.remote_mode,
        "status": payload.status,
        "createdAt": now,
        "updatedAt": now,
    }


@router.post("/search")
async def search_jobs(keywords: str = Query(min_length=1), location: str = ""):
    if not settings.jooble_api_key:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Jooble is not configured")
    try:
        async with httpx.AsyncClient(timeout=8) as client:
            response = await client.post(
                f"https://pk.jooble.org/api/{settings.jooble_api_key}",
                json={"keywords": keywords, "location": location},
            )
    except httpx.RequestError:
        logger.exception("Jooble request failed")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Jooble is unavailable")
    if response.status_code != 200:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Jooble request failed")
    try:
        payload = response.json()
    except ValueError:
        logger.exception("Jooble returned invalid JSON")
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, "Jooble returned invalid data")
    jobs = payload.get("jobs", [])
    normalized = []
    seen = set()
    for job in jobs:
        item = normalize_external_job(job)
        if item and item["id"] not in seen:
            seen.add(item["id"])
            normalized.append(item)
    return {"jobs": normalized}


@router.get("")
async def discover(
    source: str = "all",
    keywords: str = "",
    location: str = "",
    limit: int = Query(default=25, ge=1, le=100),
):
    query = {"status": "published"}
    if source in ("recruiter", "careermatch"):
        query["source"] = "recruiter"
    elif source == "jooble":
        query["source"] = "jooble"
    if keywords.strip():
        term = re.compile(re.escape(keywords.strip()), re.IGNORECASE)
        query["$or"] = [
            {"title": term},
            {"company": term},
            {"description": term},
            {"requiredSkills": term},
        ]
    if location.strip():
        query["location"] = re.compile(re.escape(location.strip()), re.IGNORECASE)
    cursor = db().jobs.find(query).sort("createdAt", -1).limit(limit)
    return {"jobs": [public_job(job) async for job in cursor]}


@router.get("/{job_id}")
async def job_detail(job_id: str):
    job = await db().jobs.find_one({
        "_id": job_id,
        "source": "recruiter",
        "status": "published",
    })
    if not job:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    return public_job(job)


@router.post("", status_code=201)
async def create_job(payload: JobCreate, user=Depends(require_role("recruiter"))):
    now = datetime.now(timezone.utc)
    profile = await db().recruiter_profiles.find_one({"userId": user["_id"]})
    if not profile:
        raise HTTPException(status.HTTP_409_CONFLICT, "Recruiter profile is required")
    job = build_recruiter_job(payload, user, profile, now)
    try:
        await db().jobs.insert_one(job)
    except DuplicateKeyError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Job already exists")
    except PyMongoError:
        logger.exception("MongoDB job insert failed")
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Database unavailable")
    return public_job(job)


@router.put("/{job_id}")
async def edit_job(job_id: str, payload: JobUpdate, user=Depends(require_role("recruiter"))):
    fields = {
        "title": payload.title,
        "description": payload.description,
        "location": payload.location,
        "employmentType": payload.employment_type,
        "experienceLevel": payload.experience_level,
        "requiredSkills": payload.required_skills,
        "preferredSkills": payload.preferred_skills,
        "salary": payload.salary,
        "applicationUrl": str(payload.application_url) if payload.application_url else None,
        "applicationInstructions": payload.application_instructions,
        "applicationDeadline": payload.application_deadline,
        "remoteMode": payload.remote_mode,
        "status": payload.status,
    }
    result = await db().jobs.update_one(
        {"_id": job_id, "recruiterId": user["_id"], "source": "recruiter"},
        {"$set": {**fields, "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    return {"ok": True}


@router.patch("/{job_id}/status")
async def update_job_status(
    job_id: str,
    payload: JobStatusUpdate,
    user=Depends(require_role("recruiter")),
):
    result = await db().jobs.update_one(
        {"_id": job_id, "recruiterId": user["_id"], "source": "recruiter"},
        {"$set": {"status": payload.status, "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    return {"ok": True}


@router.delete("/{job_id}")
async def delete_job(job_id: str, user=Depends(require_role("recruiter"))):
    result = await db().jobs.delete_one(
        {"_id": job_id, "recruiterId": user["_id"], "source": "recruiter"}
    )
    if not result.deleted_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    return {"ok": True}
