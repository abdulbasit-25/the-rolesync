from datetime import datetime, timezone

from backend.routers.jobs import build_recruiter_job, normalize_external_job
from backend.schemas import JobCreate


def test_recruiter_job_omits_external_id():
    payload = JobCreate(
        title="React Developer",
        description="Build a production React application.",
        location="Remote",
        required_skills=["React"],
    )
    job = build_recruiter_job(
        payload,
        {"_id": "recruiter-1"},
        {"companyName": "Example Co"},
        datetime.now(timezone.utc),
    )
    assert "externalId" not in job
    assert job["source"] == "recruiter"
    assert job["status"] == "published"


def test_recruiter_job_can_be_saved_as_draft():
    payload = JobCreate(
        title="Python Developer",
        description="Build Python services.",
        location="Remote",
        status="draft",
    )
    job = build_recruiter_job(
        payload,
        {"_id": "recruiter-1"},
        {"companyName": "Example Co"},
        datetime.now(timezone.utc),
    )
    assert job["status"] == "draft"


def test_external_job_normalization_uses_stable_id():
    job = normalize_external_job({
        "id": "job-123",
        "title": "Python Developer",
        "link": "https://example.com/job-123",
    })
    assert job["id"] == "jooble:job-123"
    assert job["externalId"] == "job-123"


def test_external_job_without_identity_is_rejected():
    assert normalize_external_job({"title": "No identity"}) is None
