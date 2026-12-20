import asyncio
from datetime import datetime, timezone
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
from backend.main import app
from backend.security import create_session


def test_analysis_api_separates_scores_and_normalizes_legacy_records():
    if settings.mongodb_database != "rolesync-dashboard-testing":
        pytest.skip("Analysis route integration test requires the test database")
    if not settings.mongodb_uri or not settings.session_secret:
        pytest.skip("Analysis route integration test requires database and session settings")

    if settings.mongodb_uri.startswith("mongodb+srv://"):
        hostname = urlparse(settings.mongodb_uri).hostname
        try:
            dns.resolver.resolve(
                f"_mongodb._tcp.{hostname}", "SRV", lifetime=5
            )
        except dns.exception.DNSException as exc:
            pytest.skip(
                f"Analysis route integration test cannot resolve test MongoDB "
                f"({type(exc).__name__})"
            )

    async def exercise_routes():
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
                f"Analysis route integration test cannot reach test MongoDB "
                f"({type(exc).__name__})"
            )

        user_id = uuid4().hex
        profile_id = uuid4().hex
        legacy_model_id = uuid4().hex
        legacy_unknown_id = uuid4().hex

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
                {"_id": profile_id, "userId": user_id, "name": "Test Profile"}
            )
            await database.analysis_results.insert_many(
                [
                    {
                        "_id": legacy_model_id,
                        "userId": user_id,
                        "profileId": profile_id,
                        "jobTitle": "Legacy model result",
                        "jobDescription": "Legacy model test.",
                        "compatibilityScore": 69,
                        "result": {"strong": False, "confidence": 69},
                        "createdAt": datetime.now(timezone.utc),
                    },
                    {
                        "_id": legacy_unknown_id,
                        "userId": user_id,
                        "profileId": profile_id,
                        "jobTitle": "Legacy score",
                        "jobDescription": "Historical score test.",
                        "compatibilityScore": 57,
                        "result": {},
                        "createdAt": datetime.now(timezone.utc),
                    },
                ]
            )

            path = f"/api/career-profiles/{profile_id}/analyses"
            transport = httpx.ASGITransport(app=app)
            async with httpx.AsyncClient(
                transport=transport, base_url="http://test"
            ) as request_client:
                request_client.cookies.set(
                    "session", create_session(user_id, "job_seeker")
                )
                strong_response = await request_client.post(
                    path,
                    json={
                        "job_title": "Strong model result",
                        "job_description": "Python API position.",
                        "model_confidence": 88,
                        "result": {"strong": True, "confidence": 88},
                    },
                )
                weak_response = await request_client.post(
                    path,
                    json={
                        "job_title": "Weak model result",
                        "job_description": "Java systems position.",
                        "model_confidence": 63,
                        "result": {"strong": False, "confidence": 63},
                    },
                )
                compatibility_response = await request_client.post(
                    path,
                    json={
                        "job_title": "Ranked job",
                        "job_description": "Weighted ranking result.",
                        "compatibility_score": 74,
                    },
                )
                listed = await request_client.get(path)

            assert strong_response.status_code == 201, strong_response.text
            assert weak_response.status_code == 201, weak_response.text
            assert compatibility_response.status_code == 201, compatibility_response.text

            strong = strong_response.json()
            weak = weak_response.json()
            compatibility = compatibility_response.json()
            assert strong["modelConfidence"] == 88
            assert strong["compatibilityScore"] is None
            assert strong["scoreType"] == "model_confidence"
            assert weak["modelConfidence"] == 63
            assert weak["compatibilityScore"] is None
            assert compatibility["compatibilityScore"] == 74
            assert compatibility["modelConfidence"] is None
            assert compatibility["scoreType"] == "compatibility"

            stored_strong = await database.analysis_results.find_one(
                {"_id": strong["id"]}
            )
            assert stored_strong["modelConfidence"] == 88
            assert stored_strong["compatibilityScore"] is None
            assert stored_strong["scoreType"] == "model_confidence"

            assert listed.status_code == 200, listed.text
            analyses = {item["id"]: item for item in listed.json()["analyses"]}
            legacy_model = analyses[legacy_model_id]
            assert legacy_model["modelConfidence"] == 69
            assert legacy_model["compatibilityScore"] is None
            assert legacy_model["scoreType"] == "model_confidence"
            legacy_unknown = analyses[legacy_unknown_id]
            assert legacy_unknown["historicalScore"] == 57
            assert legacy_unknown["compatibilityScore"] is None
            assert legacy_unknown["scoreType"] == "legacy_unknown"

            stored_legacy_model = await database.analysis_results.find_one(
                {"_id": legacy_model_id}
            )
            assert stored_legacy_model["compatibilityScore"] == 69
            assert "modelConfidence" not in stored_legacy_model
        finally:
            try:
                await database.analysis_results.delete_many({"userId": user_id})
                await database.career_profiles.delete_one({"_id": profile_id})
                await database.users.delete_one({"_id": user_id})
            finally:
                client.close()
                database_module.client = previous_client

    asyncio.run(exercise_routes())
