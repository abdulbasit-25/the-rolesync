from datetime import datetime, timezone

from backend.schemas import (
    AnalysisCreate,
    CareerProfileUpdate,
    ResumeVersionCreate,
)


def test_profile_update_only_contains_supplied_fields():
    payload = CareerProfileUpdate(name="Updated Name")
    assert payload.dict(exclude_unset=True) == {"name": "Updated Name"}


def test_resume_version_can_be_saved_without_activating():
    payload = ResumeVersionCreate(
        file_name="resume.pdf",
        extracted_text="Python developer",
        activate=False,
    )
    assert payload.activate is False


def test_analysis_accepts_historical_created_at():
    created_at = datetime(2026, 1, 2, tzinfo=timezone.utc)
    payload = AnalysisCreate(
        job_title="Python Developer",
        job_description="Build Python APIs.",
        compatibility_score=80,
        created_at=created_at,
    )
    assert payload.created_at == created_at


def test_model_confidence_is_not_a_compatibility_score():
    payload = AnalysisCreate(
        job_title="Python Developer",
        job_description="Build Python APIs.",
        model_confidence=82,
        result={"strong": True, "confidence": 82},
    )

    assert payload.model_confidence == 82
    assert payload.compatibility_score is None
