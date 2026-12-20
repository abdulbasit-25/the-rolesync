from motor.motor_asyncio import AsyncIOMotorClient
from .config import settings

client: AsyncIOMotorClient | None = None
OLD_EXTERNAL_JOB_INDEX = "source_1_externalId_1"
EXTERNAL_JOB_INDEX = "external_job_unique"
OLD_SAVED_JOB_INDEX = "userId_1_jobId_1"
SAVED_JOB_INDEX = "saved_job_profile_unique"
OLD_APPLICATION_INDEX = "userId_1_jobId_1"
APPLICATION_INDEX = "application_profile_unique"

REQUIRED_COLLECTIONS = (
    "users",
    "job_seeker_profiles",
    "recruiter_profiles",
    "career_profiles",
    "resume_versions",
    "analysis_results",
    "saved_jobs",
    "applications",
    "jobs",
    "notifications",
    "admin_logs",
    "career_gap_analyses",
    "career_roadmaps",
    "resume_comparisons",
    "job_description_analyses",
    "interview_sessions",
    "recruiter_interviews",
    "platform_settings",
)


def external_job_index_is_current(index_info):
    index = index_info.get(EXTERNAL_JOB_INDEX)
    if not index:
        return False
    return (
        index.get("unique") is True
        and index.get("key") == [("source", 1), ("externalId", 1)]
        and index.get("partialFilterExpression") == {
            "externalId": {"$type": "string"}
        }
    )


async def ensure_external_job_index(jobs):
    index_info = await jobs.index_information()
    needs_create = not external_job_index_is_current(index_info)
    if OLD_EXTERNAL_JOB_INDEX in index_info:
        await jobs.drop_index(OLD_EXTERNAL_JOB_INDEX)
    if EXTERNAL_JOB_INDEX in index_info and needs_create:
        await jobs.drop_index(EXTERNAL_JOB_INDEX)
    if needs_create:
        await jobs.create_index(
            [("source", 1), ("externalId", 1)],
            unique=True,
            partialFilterExpression={"externalId": {"$type": "string"}},
            name=EXTERNAL_JOB_INDEX,
        )


async def ensure_profile_scoped_index(collection, old_name, new_name):
    index_info = await collection.index_information()
    if old_name in index_info:
        await collection.drop_index(old_name)
    if new_name in index_info:
        await collection.drop_index(new_name)
    await collection.create_index(
        [("userId", 1), ("profileId", 1), ("jobId", 1)],
        unique=True,
        partialFilterExpression={
            "profileId": {"$type": "string"},
            "jobId": {"$type": "string"},
        },
        name=new_name,
    )


async def ensure_collections(database):
    existing = set(await database.list_collection_names())
    for name in REQUIRED_COLLECTIONS:
        if name not in existing:
            await database.create_collection(name)


async def connect():
    global client
    if not settings.mongodb_uri:
        raise RuntimeError("MONGODB_URI is required")
    if client is None:
        client = AsyncIOMotorClient(
            settings.mongodb_uri,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
        )
    await client.admin.command("ping")
    db = client[settings.mongodb_database]
    await ensure_collections(db)
    await db.users.create_index("email", unique=True)
    await db.users.create_index([("role", 1), ("accountStatus", 1)])
    await db.users.create_index("createdAt")
    await ensure_external_job_index(db.jobs)
    await db.jobs.create_index([("recruiterId", 1), ("status", 1)])
    await db.jobs.create_index([("status", 1), ("createdAt", -1)])
    await ensure_profile_scoped_index(
        db.saved_jobs, OLD_SAVED_JOB_INDEX, SAVED_JOB_INDEX
    )
    await ensure_profile_scoped_index(
        db.applications, OLD_APPLICATION_INDEX, APPLICATION_INDEX
    )
    await db.career_profiles.create_index([("userId", 1), ("status", 1)])
    await db.resume_versions.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.analysis_results.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.career_gap_analyses.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.career_roadmaps.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.resume_comparisons.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.job_description_analyses.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.interview_sessions.create_index(
        [("profileId", 1), ("createdAt", -1)]
    )
    await db.applications.create_index([("recruiterId", 1), ("status", 1)])
    await db.applications.create_index([("status", 1), ("appliedAt", -1)])
    await db.recruiter_interviews.create_index(
        [("recruiterId", 1), ("scheduledAt", 1)]
    )
    await db.admin_logs.create_index([("createdAt", -1)])


async def disconnect():
    global client
    if client:
        client.close()
        client = None


async def ping():
    if client is None:
        raise RuntimeError("Database is not connected")
    await client.admin.command("ping")


def db():
    global client
    if client is None:
        if not settings.mongodb_uri:
            raise RuntimeError("MONGODB_URI is required")
        client = AsyncIOMotorClient(
            settings.mongodb_uri,
            connect=False,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
        )
    return client[settings.mongodb_database]

