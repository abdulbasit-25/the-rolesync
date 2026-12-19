from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from backend import security
from backend.schemas import RegisterRequest


def test_password_is_hashed_and_verified():
    password_hash = security.hash_password("correct horse battery staple")
    assert password_hash != "correct horse battery staple"
    assert security.verify_password("correct horse battery staple", password_hash)
    assert not security.verify_password("wrong password", password_hash)


def test_session_round_trip(monkeypatch):
    monkeypatch.setattr(
        security,
        "settings",
        SimpleNamespace(session_secret="test-secret", session_days=7),
    )
    token = security.create_session("user-1", "job_seeker")
    payload = security.decode_session(token)
    assert payload["sub"] == "user-1"
    assert payload["role"] == "job_seeker"


def test_public_registration_cannot_choose_admin():
    with pytest.raises(ValidationError):
        RegisterRequest(
            name="Test User",
            email="test@example.com",
            password="long-password",
            confirm_password="long-password",
            role="admin",
        )


def test_registration_requires_matching_passwords():
    with pytest.raises(ValidationError):
        RegisterRequest(
            name="Test User",
            email="test@example.com",
            password="long-password",
            confirm_password="different-password",
            role="job_seeker",
        )
