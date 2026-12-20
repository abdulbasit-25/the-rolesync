import asyncio
from urllib.parse import urlparse
from uuid import uuid4

import dns.exception
import dns.resolver
import httpx
import pytest
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo.errors import PyMongoError

from backend import database as database_module
from backend.config import settings
from backend.dependencies import current_user
from backend.main import app
from backend.security import create_session


INTERVIEW_PATH = "/api/career-profiles/test-profile/interviews"
INTERVIEW_PAYLOAD = {
    "job_title": "Backend engineer",
    "job_description": "Build and maintain Python APIs for customers.",
}


async def post_interview():
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(
        transport=transport, base_url="http://test"
    ) as client:
        return await client.post(INTERVIEW_PATH, json=INTERVIEW_PAYLOAD)


def test_interview_route_rejects_unauthenticated_request():
    response = asyncio.run(post_interview())

    assert response.status_code == 401


def test_interview_route_rejects_wrong_role():
    async def recruiter_user():
        return {"_id": "test-recruiter", "role": "recruiter"}

    app.dependency_overrides[current_user] = recruiter_user
    try:
        response = asyncio.run(post_interview())
    finally:
        app.dependency_overrides.pop(current_user, None)

    assert response.status_code == 403


def test_interview_creation_persists_authenticated_user():
    if settings.mongodb_database != "rolesync-dashboard-testing":
        pytest.skip("Interview route integration test requires the test database")
    if not settings.mongodb_uri or not settings.session_secret:
        pytest.skip("Interview route integration test requires database and session settings")

    if settings.mongodb_uri.startswith("mongodb+srv://"):
        hostname = urlparse(settings.mongodb_uri).hostname
        try:
            dns.resolver.resolve(
                f"_mongodb._tcp.{hostname}", "SRV", lifetime=5
            )
        except dns.exception.DNSException as exc:
            pytest.skip(
                f"Interview route integration test cannot resolve test MongoDB "
                f"({type(exc).__name__})"
            )

    async def exercise_route():
        client = AsyncIOMotorClient(
            settings.mongodb_uri,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
        )
        previous_client = database_module.client
        database_module.client = client
        database = client[settings.mongodb_database]

        try:
            await asyncio.wait_for(client.admin.command("ping"), timeout=10)
        except (PyMongoError, asyncio.TimeoutError) as exc:
            client.close()
            database_module.client = previous_client
            pytest.skip(
                f"Interview route integration test cannot reach test MongoDB "
                f"({type(exc).__name__})"
            )

        user_id = uuid4().hex
        profile_id = uuid4().hex

        try:
            await database.users.insert_one(
                {
                    "_id": user_id,
                    "email": f"{user_id}@example.test",
                    "role": "job_seeker",
                    "accountStatus": "active",
                }
            )
            await database.career_profiles.insert_one(
                {
                    "_id": profile_id,
                    "userId": user_id,
                    "skills": ["Python"],
                    "experience": [],
                    "projects": [],
                    "education": [],
                }
            )

            path = f"/api/career-profiles/{profile_id}/interviews"
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test"
            ) as request_client:
                request_client.cookies.set(
                    "session", create_session(user_id, "job_seeker")
                )
                response = await request_client.post(
                    path,
                    json=INTERVIEW_PAYLOAD,
                )

            assert response.status_code == 201, response.text
            created = response.json()
            persisted = await database.interview_sessions.find_one(
                {"_id": created["id"]}
            )
            assert persisted is not None
            assert persisted["userId"] == user_id
            assert persisted["profileId"] == profile_id
        finally:
            try:
                await database.interview_sessions.delete_many({"userId": user_id})
                await database.career_profiles.delete_one({"_id": profile_id})
                await database.users.delete_one({"_id": user_id})
            finally:
                client.close()
                database_module.client = previous_client

    asyncio.run(exercise_route())
