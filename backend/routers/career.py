from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import DuplicateKeyError

from ..database import db
from ..dependencies import require_role
from ..schemas import (
    AnalysisCreate,
    CareerProfileCreate,
    CareerProfileUpdate,
    ExternalApplicationCreate,
    ResumeVersionCreate,
    SavedJobCreate,
    SavedJobUpdate,
)

router = APIRouter(prefix="/api/career-profiles", tags=["career profiles"])


def public(document):
    document["id"] = str(document.pop("_id"))
    return document


def analysis_score_type(compatibility_score, model_confidence):
    if compatibility_score is not None and model_confidence is not None:
        return "both"
    if model_confidence is not None:
        return "model_confidence"
    if compatibility_score is not None:
        return "compatibility"
    return "unscored"


def public_analysis(document):
    if not document.get("scoreType"):
        compatibility_score = document.get("compatibilityScore")
        model_confidence = document.get("modelConfidence")
        result = document.get("result")
        if model_confidence is not None:
            document["scoreType"] = analysis_score_type(
                compatibility_score, model_confidence
            )
        elif (
            isinstance(result, dict)
            and isinstance(result.get("strong"), bool)
            and isinstance(result.get("confidence"), (int, float))
            and not isinstance(result.get("confidence"), bool)
        ):
            document["modelConfidence"] = result["confidence"]
            document["compatibilityScore"] = None
            document["scoreType"] = "model_confidence"
        elif compatibility_score is not None:
            document["historicalScore"] = compatibility_score
            document["compatibilityScore"] = None
            document["scoreType"] = "legacy_unknown"
        else:
            document["scoreType"] = "unscored"
    return public(document)


async def owned_profile(profile_id: str, user):
    profile = await db().career_profiles.find_one(
        {"_id": profile_id, "userId": user["_id"]}
    )
    if not profile:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Career profile not found")
    return profile


@router.get("")
async def list_profiles(
    include_archived: bool = False,
    limit: int = Query(default=50, ge=1, le=100),
    user=Depends(require_role("job_seeker")),
):
    query = {"userId": user["_id"]}
    if not include_archived:
        query["status"] = {"$ne": "archived"}
    cursor = db().career_profiles.find(query).sort("createdAt", -1).limit(limit)
    return {"profiles": [public(item) async for item in cursor]}


@router.post("", status_code=201)
async def create_profile(
    payload: CareerProfileCreate,
    user=Depends(require_role("job_seeker")),
):
    now = datetime.now(timezone.utc)
    profile = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "name": payload.name.strip(),
        "headline": payload.headline,
        "location": payload.location,
        "email": str(payload.email) if payload.email else None,
        "linkedinUrl": str(payload.linkedin_url) if payload.linkedin_url else None,
        "portfolioUrl": str(payload.portfolio_url) if payload.portfolio_url else None,
        "githubUrl": str(payload.github_url) if payload.github_url else None,
        "skills": payload.skills,
        "education": payload.education,
        "experience": payload.experience,
        "projects": payload.projects,
        "certifications": payload.certifications,
        "careerPreferences": payload.career_preferences,
        "status": "active",
        "createdAt": now,
        "updatedAt": now,
    }
    await db().career_profiles.insert_one(profile)
    return public(profile)


@router.get("/{profile_id}")
async def get_profile(
    profile_id: str,
    user=Depends(require_role("job_seeker")),
):
    return public(await owned_profile(profile_id, user))


@router.put("/{profile_id}")
async def update_profile(
    profile_id: str,
    payload: CareerProfileUpdate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    updates = payload.dict(exclude_unset=True)
    if "name" in updates and updates["name"]:
        updates["name"] = updates["name"].strip()
    for key in ("email", "linkedin_url", "portfolio_url", "github_url"):
        if key in updates and updates[key] is not None:
            updates[key] = str(updates[key])
    field_map = {
        "linkedin_url": "linkedinUrl",
        "portfolio_url": "portfolioUrl",
        "github_url": "githubUrl",
        "career_preferences": "careerPreferences",
    }
    updates = {field_map.get(key, key): value for key, value in updates.items()}
    if not updates:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No profile changes supplied")
    updates["updatedAt"] = datetime.now(timezone.utc)
    await db().career_profiles.update_one(
        {"_id": profile_id, "userId": user["_id"]},
        {"$set": updates},
    )
    return {"ok": True}


@router.delete("/{profile_id}")
async def archive_profile(
    profile_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    await db().career_profiles.update_one(
        {"_id": profile_id, "userId": user["_id"]},
        {"$set": {"status": "archived", "updatedAt": datetime.now(timezone.utc)}},
    )
    return {"ok": True}


@router.post("/{profile_id}/resume-versions", status_code=201)
async def create_resume_version(
    profile_id: str,
    payload: ResumeVersionCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    now = datetime.now(timezone.utc)
    version = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "fileName": payload.file_name,
        "fileUrl": payload.file_url,
        "extractedText": payload.extracted_text,
        "versionLabel": payload.version_label,
        "source": payload.source,
        "isActive": payload.activate,
        "createdAt": now,
    }
    if payload.activate:
        await db().resume_versions.update_many(
            {"profileId": profile_id, "userId": user["_id"], "isActive": True},
            {"$set": {"isActive": False}},
        )
    await db().resume_versions.insert_one(version)
    return public(version)


@router.get("/{profile_id}/resume-versions")
async def list_resume_versions(
    profile_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    cursor = db().resume_versions.find(
        {"profileId": profile_id, "userId": user["_id"]}
    ).sort("createdAt", -1)
    return {"versions": [public(item) async for item in cursor]}


@router.post("/{profile_id}/resume-versions/{version_id}/activate")
async def activate_resume_version(
    profile_id: str,
    version_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    version = await db().resume_versions.find_one(
        {"_id": version_id, "profileId": profile_id, "userId": user["_id"]}
    )
    if not version:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Resume version not found")
    await db().resume_versions.update_many(
        {"profileId": profile_id, "userId": user["_id"], "isActive": True},
        {"$set": {"isActive": False}},
    )
    await db().resume_versions.update_one(
        {"_id": version_id},
        {"$set": {"isActive": True}},
    )
    return {"ok": True}


@router.delete("/{profile_id}/resume-versions/{version_id}")
async def delete_resume_version(
    profile_id: str,
    version_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    result = await db().resume_versions.delete_one(
        {"_id": version_id, "profileId": profile_id, "userId": user["_id"],
         "isActive": {"$ne": True}}
    )
    if not result.deleted_count:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            "Active resume versions cannot be deleted",
        )
    return {"ok": True}


@router.post("/{profile_id}/analyses", status_code=201)
async def create_analysis(
    profile_id: str,
    payload: AnalysisCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    if payload.resume_version_id:
        resume = await db().resume_versions.find_one(
            {
                "_id": payload.resume_version_id,
                "profileId": profile_id,
                "userId": user["_id"],
            }
        )
        if not resume:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Resume version not found")
    now = payload.created_at or datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "resumeVersionId": payload.resume_version_id,
        "jobTitle": payload.job_title,
        "companyName": payload.company_name,
        "jobDescription": payload.job_description,
        "compatibilityScore": payload.compatibility_score,
        "modelConfidence": payload.model_confidence,
        "scoreType": analysis_score_type(
            payload.compatibility_score, payload.model_confidence
        ),
        "detectedSkills": payload.detected_skills,
        "matchedSkills": payload.matched_skills,
        "missingSkills": payload.missing_skills,
        "result": payload.result,
        "modelMetadata": payload.model_metadata,
        "createdAt": now,
    }
    await db().analysis_results.insert_one(record)
    return public_analysis(record)


@router.get("/{profile_id}/analyses")
async def list_analyses(
    profile_id: str,
    limit: int = Query(default=50, ge=1, le=100),
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    cursor = db().analysis_results.find(
        {"profileId": profile_id, "userId": user["_id"]}
    ).sort("createdAt", -1).limit(limit)
    return {"analyses": [public_analysis(item) async for item in cursor]}


@router.delete("/{profile_id}/analyses/{analysis_id}")
async def delete_analysis(
    profile_id: str,
    analysis_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    result = await db().analysis_results.delete_one(
        {"_id": analysis_id, "profileId": profile_id, "userId": user["_id"]}
    )
    if not result.deleted_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Analysis not found")
    return {"ok": True}


@router.post("/{profile_id}/saved-jobs", status_code=201)
async def save_job(
    profile_id: str,
    payload: SavedJobCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    job_id = payload.job_id or payload.job_snapshot.get("id")
    if not job_id:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Job identity is required")
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "jobId": str(job_id),
        "source": payload.source,
        "jobSnapshot": payload.job_snapshot,
        "status": payload.status,
        "savedAt": now,
    }
    try:
        await db().saved_jobs.insert_one(record)
    except DuplicateKeyError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Job already saved")
    return public(record)


@router.get("/{profile_id}/saved-jobs")
async def list_saved_jobs(
    profile_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    cursor = db().saved_jobs.find(
        {"profileId": profile_id, "userId": user["_id"]}
    ).sort("savedAt", -1)
    return {"jobs": [public(item) async for item in cursor]}


@router.delete("/{profile_id}/saved-jobs/{job_id}")
async def unsave_job(
    profile_id: str,
    job_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    result = await db().saved_jobs.delete_one(
        {"profileId": profile_id, "userId": user["_id"], "jobId": job_id}
    )
    if not result.deleted_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Saved job not found")
    return {"ok": True}


@router.patch("/{profile_id}/saved-jobs/{job_id}/status")
async def update_saved_job_status(
    profile_id: str,
    job_id: str,
    payload: SavedJobUpdate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    result = await db().saved_jobs.update_one(
        {"profileId": profile_id, "userId": user["_id"], "jobId": job_id},
        {"$set": {"status": payload.status, "updatedAt": datetime.now(timezone.utc)}},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Saved job not found")
    return {"ok": True}


@router.post("/{profile_id}/external-applications", status_code=201)
async def record_external_application(
    profile_id: str,
    payload: ExternalApplicationCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    if payload.resume_version_id:
        resume = await db().resume_versions.find_one(
            {
                "_id": payload.resume_version_id,
                "profileId": profile_id,
                "userId": user["_id"],
            }
        )
        if not resume:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Resume version not found")
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "jobId": payload.job_id,
        "externalUrl": str(payload.external_url),
        "jobSnapshot": payload.job_snapshot,
        "applicationSource": "external",
        "resumeVersionId": payload.resume_version_id,
        "compatibilityScore": payload.compatibility_score,
        "status": "applied",
        "statusHistory": [{
            "status": "applied",
            "changedAt": now,
            "source": "user",
        }],
        "appliedAt": payload.applied_at or now,
        "updatedAt": now,
    }
    try:
        await db().applications.insert_one(record)
    except DuplicateKeyError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Application already recorded")
    return public(record)
