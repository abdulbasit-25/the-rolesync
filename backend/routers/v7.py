from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import db
from ..dependencies import require_role
from ..schemas import (
    RecruiterCompanyUpdate,
    RecruiterApplicationUpdate,
    RecruiterInterviewCreate,
    RecruiterInterviewUpdate,
)

router = APIRouter(tags=["RoleSync V7"])


def public(document):
    document["id"] = str(document.pop("_id"))
    return document


def iso(value):
    return value.isoformat() if isinstance(value, datetime) else value


async def recruiter_owned_application(application_id, user):
    application = await db().applications.find_one(
        {"_id": application_id, "recruiterId": user["_id"]}
    )
    if not application:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Application not found")
    return application


@router.get("/api/recruiter/overview")
async def recruiter_overview(user=Depends(require_role("recruiter"))):
    d = db()
    jobs = [item async for item in d.jobs.find({
        "recruiterId": user["_id"], "source": "recruiter"
    })]
    applications = [item async for item in d.applications.find({
        "recruiterId": user["_id"]
    })]
    status_counts = {}
    for application in applications:
        key = application.get("status", "applied")
        status_counts[key] = status_counts.get(key, 0) + 1
    recent_cutoff = datetime.now(timezone.utc) - timedelta(days=7)
    new_applicants = sum(
        1 for item in applications
        if item.get("appliedAt") and item["appliedAt"] >= recent_cutoff
    )
    job_counts = {}
    for job in jobs:
        key = job.get("status", "draft")
        job_counts[key] = job_counts.get(key, 0) + 1
    recent_jobs = sorted(jobs, key=lambda item: item.get("createdAt"), reverse=True)[:5]
    recent_applications = sorted(
        applications, key=lambda item: item.get("appliedAt"), reverse=True
    )[:5]
    for application in recent_applications:
        applicant = await d.users.find_one(
            {"_id": application.get("userId")},
            {"passwordHash": 0},
        )
        application["applicant"] = {
            "name": applicant.get("name", "") if applicant else "",
            "email": applicant.get("email", "") if applicant else "",
        }
    return {
        "totals": {
            "jobs": len(jobs),
            "publishedJobs": job_counts.get("published", 0),
            "draftJobs": job_counts.get("draft", 0),
            "closedJobs": job_counts.get("closed", 0),
            "applicants": len(applications),
            "newApplicants": new_applicants,
            "underReview": status_counts.get("under_review", 0),
            "shortlisted": status_counts.get("shortlisted", 0),
            "interviews": status_counts.get("interview", 0),
            "hired": status_counts.get("hired", 0) + status_counts.get("accepted", 0),
        },
        "jobStatusCounts": job_counts,
        "applicationStatusCounts": status_counts,
        "recentJobs": [public(item) for item in recent_jobs],
        "recentApplications": [public(item) for item in recent_applications],
    }


@router.get("/api/recruiter/applicants")
async def recruiter_applicants(user=Depends(require_role("recruiter"))):
    d = db()
    items = []
    cursor = d.applications.find({"recruiterId": user["_id"]}).sort("appliedAt", -1)
    async for application in cursor:
        applicant = await d.users.find_one(
            {"_id": application.get("userId")}, {"passwordHash": 0}
        )
        profile = await d.job_seeker_profiles.find_one(
            {"userId": application.get("userId")},
            {"_id": 0, "userId": 0},
        )
        job = await d.jobs.find_one({"_id": application.get("jobId")})
        resume = None
        if application.get("resumeVersionId"):
            resume = await d.resume_versions.find_one({
                "_id": application.get("resumeVersionId"),
                "userId": application.get("userId"),
            })
        resume = None
        if application.get("resumeVersionId"):
            resume = await d.resume_versions.find_one({
                "_id": application.get("resumeVersionId"),
                "userId": application.get("userId"),
            })
        application["applicant"] = {
            "name": applicant.get("name", "") if applicant else "",
            "email": applicant.get("email", "") if applicant else "",
            "profile": profile or {},
            "resume": (
                {
                    "id": str(resume["_id"]),
                    "fileName": resume.get("fileName", ""),
                    "versionLabel": resume.get("versionLabel", ""),
                    "extractedText": resume.get("extractedText", ""),
                    "createdAt": resume.get("createdAt"),
                }
                if resume else None
            ),
        }
        application["job"] = {
            "id": str(job["_id"]),
            "title": job.get("title", ""),
        } if job else None
        items.append(public(application))
    return {"applications": items}


@router.get("/api/recruiter/applications/{application_id}")
async def recruiter_application_detail(
    application_id: str,
    user=Depends(require_role("recruiter")),
):
    d = db()
    application = await recruiter_owned_application(application_id, user)
    applicant = await d.users.find_one(
        {"_id": application.get("userId")},
        {"passwordHash": 0},
    )
    profile = await d.job_seeker_profiles.find_one(
        {"userId": application.get("userId")},
        {"_id": 0, "userId": 0},
    )
    job = await d.jobs.find_one({"_id": application.get("jobId")})
    resume = None
    if application.get("resumeVersionId"):
        resume = await d.resume_versions.find_one({
            "_id": application.get("resumeVersionId"),
            "userId": application.get("userId"),
        })
    history = []
    for item in application.get("statusHistory", []):
        entry = dict(item)
        changed_by = entry.get("changedBy")
        if changed_by:
            changer = await d.users.find_one(
                {"_id": changed_by},
                {"name": 1},
            )
            entry["changedByName"] = changer.get("name", "") if changer else ""
        history.append(entry)
    public_application = dict(application)
    public_application["id"] = str(public_application.pop("_id"))
    public_application.pop("recruiterId", None)
    public_application.pop("userId", None)
    return {
        "application": public_application,
        "applicant": {
            "name": applicant.get("name", "") if applicant else "",
            "email": applicant.get("email", "") if applicant else "",
        },
        "profile": profile or {},
        "resume": (
            {
                "id": str(resume["_id"]),
                "fileName": resume.get("fileName", ""),
                "versionLabel": resume.get("versionLabel", ""),
                "extractedText": resume.get("extractedText", ""),
                "createdAt": resume.get("createdAt"),
            }
            if resume else None
        ),
        "job": {
            "id": str(job["_id"]),
            "title": job.get("title", ""),
            "company": job.get("company", ""),
            "location": job.get("location", ""),
        } if job else None,
        "statusHistory": history,
    }


@router.put("/api/recruiter/applications/{application_id}")
async def recruiter_update_application(
    application_id: str,
    payload: RecruiterApplicationUpdate,
    user=Depends(require_role("recruiter")),
):
    next_status = payload.status
    application = await recruiter_owned_application(application_id, user)
    previous = application.get("status", "applied")
    now = datetime.now(timezone.utc)
    history = application.get("statusHistory", [])
    history.append({
        "previousStatus": previous,
        "status": next_status,
        "changedBy": user["_id"],
        "changedAt": now,
        "note": (payload.notes or "")[:5000],
    })
    await db().applications.update_one(
        {"_id": application_id, "recruiterId": user["_id"]},
        {"$set": {
            "status": next_status,
            "recruiterNotes": payload.notes or "",
            "statusHistory": history,
            "updatedAt": now,
        }},
    )
    return {"ok": True}


@router.get("/api/recruiter/interviews")
async def recruiter_interviews(user=Depends(require_role("recruiter"))):
    cursor = db().recruiter_interviews.find(
        {"recruiterId": user["_id"]}
    ).sort("scheduledAt", 1)
    return {"interviews": [public(item) async for item in cursor]}


@router.post("/api/recruiter/interviews", status_code=201)
async def create_recruiter_interview(
    payload: RecruiterInterviewCreate,
    user=Depends(require_role("recruiter")),
):
    await recruiter_owned_application(payload.application_id, user)
    now = datetime.now(timezone.utc)
    interview = {
        "_id": uuid4().hex,
        "recruiterId": user["_id"],
        "applicationId": payload.application_id,
        "scheduledAt": payload.scheduled_at,
        "interviewType": payload.interview_type,
        "meetingLocation": payload.meeting_location,
        "meetingLink": str(payload.meeting_link) if payload.meeting_link else None,
        "interviewerName": payload.interviewer_name,
        "interviewerEmail": str(payload.interviewer_email) if payload.interviewer_email else None,
        "notes": payload.notes,
        "status": "scheduled",
        "createdAt": now,
        "updatedAt": now,
    }
    await db().recruiter_interviews.insert_one(interview)
    return public(interview)


@router.patch("/api/recruiter/interviews/{interview_id}")
async def update_recruiter_interview(
    interview_id: str,
    payload: RecruiterInterviewUpdate,
    user=Depends(require_role("recruiter")),
):
    updates = payload.dict(exclude_unset=True)
    for key in ("meeting_link", "interviewer_email"):
        if key in updates and updates[key] is not None:
            updates[key] = str(updates[key])
    field_map = {
        "scheduled_at": "scheduledAt",
        "interview_type": "interviewType",
        "meeting_location": "meetingLocation",
        "meeting_link": "meetingLink",
        "interviewer_name": "interviewerName",
        "interviewer_email": "interviewerEmail",
    }
    updates = {field_map.get(key, key): value for key, value in updates.items()}
    updates["updatedAt"] = datetime.now(timezone.utc)
    result = await db().recruiter_interviews.update_one(
        {"_id": interview_id, "recruiterId": user["_id"]},
        {"$set": updates},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Interview not found")
    return {"ok": True}


@router.get("/api/recruiter/company")
async def recruiter_company(user=Depends(require_role("recruiter"))):
    profile = await db().recruiter_profiles.find_one({"userId": user["_id"]})
    if not profile:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company profile not found")
    return public(profile)


@router.put("/api/recruiter/company")
async def update_recruiter_company(
    payload: RecruiterCompanyUpdate,
    user=Depends(require_role("recruiter")),
):
    updates = payload.dict(exclude_none=True)
    for key in ("companyWebsite", "contactEmail"):
        if key in updates:
            updates[key] = str(updates[key])
    updates["updatedAt"] = datetime.now(timezone.utc)
    result = await db().recruiter_profiles.update_one(
        {"userId": user["_id"]}, {"$set": updates}
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Company profile not found")
    return {"ok": True}


@router.get("/api/recruiter/analytics")
async def recruiter_analytics(user=Depends(require_role("recruiter"))):
    d = db()
    jobs = [item async for item in d.jobs.find({
        "recruiterId": user["_id"], "source": "recruiter"
    })]
    applications = [item async for item in d.applications.find({
        "recruiterId": user["_id"]
    })]
    statuses = {}
    per_job = {}
    for application in applications:
        status_value = application.get("status", "submitted")
        statuses[status_value] = statuses.get(status_value, 0) + 1
        job_id = application.get("jobId", "")
        per_job[job_id] = per_job.get(job_id, 0) + 1
    job_labels = {
        item["_id"]: item.get("title", "Untitled")
        for item in jobs
    }
    return {
        "applicationStatuses": statuses,
        "applicationsPerJob": [
            {"jobId": job_id, "title": job_labels.get(job_id, "Unknown"), "count": count}
            for job_id, count in per_job.items()
        ],
        "hiringConversion": {
            "applications": len(applications),
            "hired": sum(
                1 for item in applications
                if item.get("status") in ("hired", "accepted")
            ),
        },
    }


@router.get("/api/recruiter/notifications")
async def recruiter_notifications(user=Depends(require_role("recruiter"))):
    cursor = db().notifications.find({"userId": user["_id"]}).sort("createdAt", -1).limit(50)
    return {"notifications": [public(item) async for item in cursor]}


@router.post("/api/recruiter/notifications/read")
async def recruiter_notifications_read(user=Depends(require_role("recruiter"))):
    await db().notifications.update_many(
        {"userId": user["_id"], "read": {"$ne": True}},
        {"$set": {"read": True, "readAt": datetime.now(timezone.utc)}},
    )
    return {"ok": True}


@router.get("/api/candidate/overview")
async def candidate_overview(
    profile_id: str | None = None,
    user=Depends(require_role("job_seeker")),
):
    d = db()
    if profile_id:
        profile = await d.career_profiles.find_one(
            {
                "_id": profile_id,
                "userId": user["_id"],
                "status": "active",
            }
        )
        if not profile:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Career profile not found")
    else:
        profile = await d.career_profiles.find_one(
            {"userId": user["_id"], "status": "active"},
            sort=[("createdAt", -1)],
        )
    resumes = await d.resume_versions.count_documents({"userId": user["_id"]})
    analyses = await d.analysis_results.count_documents({"userId": user["_id"]})
    saved = await d.saved_jobs.count_documents({"userId": user["_id"]})
    applications = [
        item
        async for item in d.applications.find(
            {"userId": user["_id"]}
        ).sort("appliedAt", -1)
    ]
    roadmaps = [item async for item in d.career_roadmaps.find({"userId": user["_id"]})]
    application_statuses = {}
    for item in applications:
        key = item.get("status", "applied")
        application_statuses[key] = application_statuses.get(key, 0) + 1
    profile_fields = (
        "name",
        "headline",
        "location",
        "email",
        "skills",
        "education",
        "experience",
        "projects",
        "certifications",
        "careerPreferences",
    )
    completed = sum(1 for key in profile_fields if profile and profile.get(key))
    recent_applications = applications[:5]
    for application in recent_applications:
        snapshot = application.get("jobSnapshot") or {}
        job_id = application.get("jobId") or snapshot.get("id")
        job = None
        if job_id and application.get("applicationSource") != "external":
            job = await d.jobs.find_one({"_id": str(job_id)})
        details = {**snapshot, **(job or {})}
        application["job"] = {
            "id": str((job or {}).get("_id") or job_id) if job_id else None,
            "title": details.get("title") or details.get("jobTitle") or "",
            "company": details.get("company") or details.get("companyName") or "",
            "location": details.get("location") or "",
        }
    return {
        "profileCompletion": round(completed / len(profile_fields) * 100),
        "resumeCount": resumes,
        "jobsAnalyzed": analyses,
        "savedJobs": saved,
        "applications": len(applications),
        "applicationStatuses": application_statuses,
        "roadmapProgress": round(
            sum(
                sum(1 for milestone in item.get("milestones", []) if milestone.get("completed"))
                / max(1, len(item.get("milestones", [])))
                for item in roadmaps
            ) / max(1, len(roadmaps)) * 100
        ),
        "recentApplications": [public(item) for item in recent_applications],
    }


@router.get("/api/candidate/notifications")
async def candidate_notifications(user=Depends(require_role("job_seeker"))):
    cursor = db().notifications.find({"userId": user["_id"]}).sort("createdAt", -1).limit(50)
    return {"notifications": [public(item) async for item in cursor]}


@router.post("/api/candidate/notifications/read")
async def candidate_notifications_read(user=Depends(require_role("job_seeker"))):
    await db().notifications.update_many(
        {"userId": user["_id"], "read": {"$ne": True}},
        {"$set": {"read": True, "readAt": datetime.now(timezone.utc)}},
    )
    return {"ok": True}
