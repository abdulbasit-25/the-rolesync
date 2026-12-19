from datetime import datetime, timezone

import pytest

from backend.seed_admin import (
    build_admin_document,
    repair_admin_updates,
)


def test_admin_document_uses_project_field_names():
    now = datetime(2026, 1, 1, tzinfo=timezone.utc)
    document = build_admin_document(
        "admin@example.com",
        "bcrypt-hash",
        now,
    )
    assert document["role"] == "admin"
    assert document["accountStatus"] == "active"
    assert document["passwordHash"] == "bcrypt-hash"
    assert document["createdAt"] == now


def test_admin_repair_preserves_valid_password_and_created_at():
    now = datetime(2026, 1, 2, tzinfo=timezone.utc)
    existing = {
        "_id": "admin-1",
        "email": "admin@example.com",
        "passwordHash": "existing-hash",
        "role": "admin",
        "createdAt": datetime(2025, 1, 1, tzinfo=timezone.utc),
    }
    updates = repair_admin_updates(
        existing,
        "admin@example.com",
        "new-hash",
        now,
    )
    assert "passwordHash" not in updates
    assert "createdAt" not in updates
    assert updates["accountStatus"] == "active"
    assert updates["emailVerified"] is True
    assert updates["updatedAt"] == now


def test_admin_repair_does_not_convert_non_admin_account():
    with pytest.raises(RuntimeError):
        repair_admin_updates(
            {
                "email": "admin@example.com",
                "role": "job_seeker",
            },
            "admin@example.com",
            "new-hash",
            datetime.now(timezone.utc),
        )
