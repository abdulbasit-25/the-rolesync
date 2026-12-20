from datetime import datetime, timezone
import logging
import re
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.errors import PyMongoError

from ..database import db, ping
from ..dependencies import require_role
from ..schemas import AdminSettingsUpdate

router = APIRouter(prefix="/api/admin", tags=["admin"])
logger = logging.getLogger(__name__)


def public(document):
    document["id"] = str(document.pop("_id"))
    return document


def pagination(page, limit, total):
    return {
        "page": page,
        "limit": limit,
        "total": total,
        "pages": max(1, (total + limit - 1) // limit),
    }


async def audit(admin, action, target_type, target_id, details):
    await db().admin_logs.insert_one({
        "_id": uuid4().hex,
        "adminId": admin["_id"],
        "action": action,
        "targetType": target_type,
        "targetId": target_id,
        "details": details,
        "createdAt": datetime.now(timezone.utc),
    })


def safe_user(item):
    item.pop("passwordHash", None)
    item["id"] = str(item.pop("_id"))
    return item


def index_safe_user(users, item):
    user_id = str(item["_id"])
    users[user_id] = safe_user(item)


@router.get("/overview")
async def overview(admin=Depends(require_role("admin"))):
    logger.info("Admin overview request", extra={"admin_id": admin["_id"]})
    d = db()
    users = d.users
    jobs = d.jobs
    applications = d.applications
    total_users = await users.count_documents({})
    active_accounts = await users.count_documents({"accountStatus": "active"})
    suspended_accounts = await users.count_documents(
        {"accountStatus": "suspended"}
    )
    recent_users = [
        safe_user(item)
        async for item in users.find(
            {}, {"passwordHash": 0}
        ).sort("createdAt", -1).limit(5)
    ]
    recent_jobs = [
        public(item)
        async for item in jobs.find(
            {"status": {"$ne": "deleted"}}
        ).sort("createdAt", -1).limit(5)
    ]
    recent_activity = [
        public(item)
        async for item in d.admin_logs.find().sort("createdAt", -1).limit(10)
    ]
    application_statuses = {}
    async for item in applications.find(
        {}, {"status": 1}
    ):
        key = item.get("status", "unknown")
        application_statuses[key] = application_statuses.get(key, 0) + 1
    try:
        await ping()
        database_health = "connected"
    except (RuntimeError, OSError, PyMongoError):
        database_health = "unavailable"
    return {
        "totals": {
            "users": total_users,
            "jobSeekers": await users.count_documents({"role": "job_seeker"}),
            "recruiters": await users.count_documents({"role": "recruiter"}),
            "admins": await users.count_documents({"role": "admin"}),
            "publishedJobs": await jobs.count_documents({"status": "published"}),
            "applications": await applications.count_documents({}),
            "activeAccounts": active_accounts,
            "suspendedAccounts": suspended_accounts,
        },
        "recentUsers": recent_users,
        "recentJobs": recent_jobs,
        "recentActivity": recent_activity,
        "applicationStatusDistribution": application_statuses,
        "platformHealth": {
            "database": database_health,
            "backend": "available",
        },
    }


@router.get("/dashboard")
async def dashboard(admin=Depends(require_role("admin"))):
    logger.info("Admin dashboard request", extra={"admin_id": admin["_id"]})
    d = db()
    return {
        "users": await d.users.count_documents({"role": "job_seeker"}),
        "recruiters": await d.users.count_documents({"role": "recruiter"}),
        "publishedJobs": await d.jobs.count_documents({"status": "published"}),
        "applications": await d.applications.count_documents({}),
    }


@router.get("/users")
async def users(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
    search: str = "",
    role: str = "",
    status_value: str = Query(default="", alias="status"),
    sort: str = "newest",
    admin=Depends(require_role("admin")),
):
    logger.info("Admin users request", extra={"admin_id": admin["_id"]})
    query = {}
    if search.strip():
        term = re.compile(re.escape(search.strip()), re.IGNORECASE)
        query["$or"] = [{"name": term}, {"email": term}]
    if role in ("job_seeker", "recruiter", "admin"):
        query["role"] = role
    if status_value in ("active", "suspended", "deleted"):
        query["accountStatus"] = status_value
    d = db()
    total = await d.users.count_documents(query)
    direction = -1 if sort != "oldest" else 1
    cursor = d.users.find(query, {"passwordHash": 0}).sort(
        "createdAt", direction
    ).skip((page - 1) * limit).limit(limit)
    items = [safe_user(item) async for item in cursor]
    recruiter_ids = [
        item["id"] for item in items if item.get("role") == "recruiter"
    ]
    profiles = {}
    if recruiter_ids:
        async for profile in d.recruiter_profiles.find(
            {"userId": {"$in": recruiter_ids}},
            {"_id": 0, "userId": 1, "companyName": 1, "verificationStatus": 1},
        ):
            profiles[profile["userId"]] = profile
    for item in items:
        item["recruiterProfile"] = profiles.get(item["id"], {})
    return {"users": items, "pagination": pagination(page, limit, total)}


@router.get("/users/{user_id}")
async def user_detail(
    user_id: str,
    admin=Depends(require_role("admin")),
):
    d = db()
    user = await d.users.find_one({"_id": user_id}, {"passwordHash": 0})
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    item = safe_user(user)
    if item.get("role") == "recruiter":
        item["recruiterProfile"] = await d.recruiter_profiles.find_one(
            {"userId": user_id},
            {"_id": 0, "userId": 0},
        )
    else:
        item["careerProfiles"] = [
            public(profile)
            async for profile in d.career_profiles.find(
                {"userId": user_id}
            ).sort("createdAt", -1)
        ]
    item["activity"] = {
        "careerProfiles": await d.career_profiles.count_documents(
            {"userId": user_id}
        ),
        "resumeVersions": await d.resume_versions.count_documents(
            {"userId": user_id}
        ),
        "analyses": await d.analysis_results.count_documents(
            {"userId": user_id}
        ),
        "savedJobs": await d.saved_jobs.count_documents(
            {"userId": user_id}
        ),
        "applications": await d.applications.count_documents(
            {"userId": user_id}
        ),
    }
    return item


@router.post("/users/{user_id}/status")
async def set_user_status(
    user_id: str,
    account_status: str,
    admin=Depends(require_role("admin")),
):
    if account_status not in ("active", "suspended"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid status")
    if user_id == admin["_id"]:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "The currently logged-in administrator cannot be changed",
        )
    result = await db().users.update_one(
        {"_id": user_id, "role": {"$ne": "admin"}},
        {"$set": {
            "accountStatus": account_status,
            "updatedAt": datetime.now(timezone.utc),
        }},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    await audit(
        admin,
        "set_user_status",
        "user",
        user_id,
        {"status": account_status},
    )
    return {"ok": True}


@router.delete("/users/{user_id}")
async def delete_user(
    user_id: str,
    admin=Depends(require_role("admin")),
):
    d = db()
    target = await d.users.find_one({"_id": user_id})
    if not target:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "User not found")
    if user_id == admin["_id"]:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "The currently logged-in administrator cannot be deleted",
        )
    if target.get("role") == "admin":
        active_admins = await d.users.count_documents({
            "role": "admin",
            "accountStatus": "active",
            "_id": {"$ne": user_id},
        })
        if active_admins < 1:
            raise HTTPException(
                status.HTTP_409_CONFLICT,
                "Another active administrator is required",
            )
    await d.users.update_one(
        {"_id": user_id},
        {"$set": {
            "accountStatus": "deleted",
            "deletedAt": datetime.now(timezone.utc),
            "deletedBy": admin["_id"],
            "updatedAt": datetime.now(timezone.utc),
        }},
    )
    await audit(admin, "delete_user", "user", user_id, {})
    return {"ok": True}


@router.get("/recruiters")
async def recruiters(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
    search: str = "",
    status_value: str = Query(default="", alias="status"),
    admin=Depends(require_role("admin")),
):
    query = {"role": "recruiter"}
    if search.strip():
        term = re.compile(re.escape(search.strip()), re.IGNORECASE)
        query["$or"] = [{"name": term}, {"email": term}]
    if status_value in ("active", "suspended", "deleted"):
        query["accountStatus"] = status_value
    d = db()
    total = await d.users.count_documents(query)
    cursor = d.users.find(query, {"passwordHash": 0}).sort(
        "createdAt", -1
    ).skip((page - 1) * limit).limit(limit)
    items = [safe_user(item) async for item in cursor]
    ids = [item["id"] for item in items]
    profiles = {}
    if ids:
        async for profile in d.recruiter_profiles.find(
            {"userId": {"$in": ids}}
        ):
            profiles[profile["userId"]] = profile
    for item in items:
        item["profile"] = profiles.get(item["id"], {})
        item["jobCount"] = await d.jobs.count_documents(
            {"recruiterId": item["id"], "status": {"$ne": "deleted"}}
        )
        item["applicationCount"] = await d.applications.count_documents(
            {"recruiterId": item["id"]}
        )
    return {"recruiters": items, "pagination": pagination(page, limit, total)}


@router.get("/recruiters/{recruiter_id}")
async def recruiter_detail(
    recruiter_id: str,
    admin=Depends(require_role("admin")),
):
    d = db()
    user = await d.users.find_one(
        {"_id": recruiter_id, "role": "recruiter"},
        {"passwordHash": 0},
    )
    if not user:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Recruiter not found")
    item = safe_user(user)
    item["profile"] = await d.recruiter_profiles.find_one(
        {"userId": recruiter_id},
        {"_id": 0, "userId": 0},
    )
    item["jobs"] = [
        public(job)
        async for job in d.jobs.find(
            {"recruiterId": recruiter_id, "status": {"$ne": "deleted"}}
        ).sort("createdAt", -1)
    ]
    item["applicationCount"] = await d.applications.count_documents(
        {"recruiterId": recruiter_id}
    )
    return item


@router.get("/jobs")
async def jobs(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
    search: str = "",
    recruiter_id: str = "",
    status_value: str = Query(default="", alias="status"),
    admin=Depends(require_role("admin")),
):
    query = {}
    if search.strip():
        term = re.compile(re.escape(search.strip()), re.IGNORECASE)
        query["$or"] = [{"title": term}, {"company": term}]
    if recruiter_id:
        query["recruiterId"] = recruiter_id
    if status_value:
        query["status"] = status_value
    d = db()
    total = await d.jobs.count_documents(query)
    cursor = d.jobs.find(query).sort("createdAt", -1).skip(
        (page - 1) * limit
    ).limit(limit)
    items = [public(item) async for item in cursor]
    recruiter_ids = [item["recruiterId"] for item in items if item.get("recruiterId")]
    recruiters = {}
    if recruiter_ids:
        async for recruiter in d.users.find(
            {"_id": {"$in": recruiter_ids}},
            {"name": 1, "email": 1},
        ):
            recruiters[str(recruiter["_id"])] = {
                "name": recruiter.get("name", ""),
                "email": recruiter.get("email", ""),
            }
    for item in items:
        item["recruiter"] = recruiters.get(item.get("recruiterId"), {})
    return {"jobs": items, "pagination": pagination(page, limit, total)}


@router.get("/jobs/{job_id}")
async def job_detail(
    job_id: str,
    admin=Depends(require_role("admin")),
):
    d = db()
    job = await d.jobs.find_one({"_id": job_id})
    if not job:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    item = public(job)
    if item.get("recruiterId"):
        recruiter = await d.users.find_one(
            {"_id": item["recruiterId"]},
            {"passwordHash": 0},
        )
        item["recruiter"] = safe_user(recruiter) if recruiter else {}
    item["applicationCount"] = await d.applications.count_documents(
        {"jobId": job_id}
    )
    return item


@router.post("/jobs/{job_id}/moderate")
async def moderate_job(
    job_id: str,
    status_value: str,
    admin=Depends(require_role("admin")),
):
    if status_value not in ("published", "rejected", "paused", "closed"):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Invalid status")
    result = await db().jobs.update_one(
        {"_id": job_id, "source": "recruiter"},
        {"$set": {
            "status": status_value,
            "updatedAt": datetime.now(timezone.utc),
        }},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    await audit(
        admin,
        "moderate_job",
        "job",
        job_id,
        {"status": status_value},
    )
    return {"ok": True}


@router.delete("/jobs/{job_id}")
async def delete_job(
    job_id: str,
    admin=Depends(require_role("admin")),
):
    result = await db().jobs.update_one(
        {"_id": job_id, "status": {"$ne": "deleted"}},
        {"$set": {
            "status": "deleted",
            "deletedAt": datetime.now(timezone.utc),
            "deletedBy": admin["_id"],
            "updatedAt": datetime.now(timezone.utc),
        }},
    )
    if not result.matched_count:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Job not found")
    await audit(admin, "delete_job", "job", job_id, {})
    return {"ok": True}


@router.get("/applications")
async def applications(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
    search: str = "",
    status_value: str = Query(default="", alias="status"),
    recruiter_id: str = "",
    admin=Depends(require_role("admin")),
):
    query = {}
    if status_value:
        query["status"] = status_value
    if recruiter_id:
        query["recruiterId"] = recruiter_id
    d = db()
    total = await d.applications.count_documents(query)
    cursor = d.applications.find(query).sort("appliedAt", -1)
    if not search.strip():
        cursor = cursor.skip((page - 1) * limit).limit(limit)
    items = [public(item) async for item in cursor]
    user_ids = list({
        value
        for item in items
        for value in (item.get("userId"), item.get("recruiterId"))
        if value
    })
    job_ids = [item["jobId"] for item in items if item.get("jobId")]
    users = {}
    jobs = {}
    if user_ids:
        async for user in d.users.find(
            {"_id": {"$in": user_ids}},
            {"passwordHash": 0},
        ):
            index_safe_user(users, user)
    if job_ids:
        async for job in d.jobs.find({"_id": {"$in": job_ids}}):
            jobs[str(job["_id"])] = public(job)
    for item in items:
        item["applicant"] = users.get(item.get("userId"), {})
        item["recruiter"] = users.get(item.get("recruiterId"), {})
        item["job"] = jobs.get(item.get("jobId"), {})
    if search.strip():
        term = search.strip().lower()
        items = [
            item for item in items
            if term in str(item.get("applicant", {}).get("name", "")).lower()
            or term in str(item.get("job", {}).get("title", "")).lower()
        ]
        total = len(items)
        items = items[(page - 1) * limit:page * limit]
    return {"applications": items, "pagination": pagination(page, limit, total)}


@router.get("/analytics")
async def analytics(admin=Depends(require_role("admin"))):
    d = db()
    async def counts(collection, field):
        values = {}
        async for item in collection.find({}, {field: 1}):
            key = item.get(field, "unknown")
            values[key] = values.get(key, 0) + 1
        return values

    async def by_day(collection, field):
        values = {}
        async for item in collection.find(
            {field: {"$type": "date"}},
            {field: 1},
        ):
            value = item.get(field)
            key = value.strftime("%Y-%m-%d")
            values[key] = values.get(key, 0) + 1
        return dict(sorted(values.items()))

    return {
        "userRoles": await counts(d.users, "role"),
        "applicationStatuses": await counts(d.applications, "status"),
        "registrationTrend": await by_day(d.users, "createdAt"),
        "jobPostingTrend": await by_day(d.jobs, "createdAt"),
        "applicationTrend": await by_day(d.applications, "appliedAt"),
        "recruiterActivity": await counts(d.jobs, "recruiterId"),
    }


@router.get("/audit-logs")
async def audit_logs(
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=25, ge=1, le=100),
    admin=Depends(require_role("admin")),
):
    d = db()
    total = await d.admin_logs.count_documents({})
    cursor = d.admin_logs.find().sort("createdAt", -1).skip(
        (page - 1) * limit
    ).limit(limit)
    return {
        "logs": [public(item) async for item in cursor],
        "pagination": pagination(page, limit, total),
    }


@router.get("/settings")
async def settings(admin=Depends(require_role("admin"))):
    settings_document = await db().platform_settings.find_one({"_id": "platform"})
    if not settings_document:
        return {
            "maintenanceMode": False,
            "allowRegistration": True,
            "allowJobPosting": True,
        }
    settings_document.pop("_id", None)
    return settings_document


@router.put("/settings")
async def update_settings(
    payload: AdminSettingsUpdate,
    admin=Depends(require_role("admin")),
):
    updates = payload.dict(exclude_unset=True)
    field_map = {
        "maintenance_mode": "maintenanceMode",
        "allow_registration": "allowRegistration",
        "allow_job_posting": "allowJobPosting",
    }
    updates = {field_map.get(key, key): value for key, value in updates.items()}
    if not updates:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "No settings supplied")
    updates["updatedAt"] = datetime.now(timezone.utc)
    await db().platform_settings.update_one(
        {"_id": "platform"},
        {"$set": updates},
        upsert=True,
    )
    await audit(admin, "update_settings", "settings", "platform", updates)
    return {"ok": True}
