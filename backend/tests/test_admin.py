from pydantic import ValidationError

from backend.routers import admin as admin_router
from backend.routers.admin import index_safe_user, pagination
from backend.schemas import AdminSettingsUpdate


def test_admin_pagination_returns_real_page_count():
    assert pagination(2, 25, 51) == {
        "page": 2,
        "limit": 25,
        "total": 51,
        "pages": 3,
    }


def test_admin_settings_only_accept_supported_fields():
    settings = AdminSettingsUpdate(
        maintenance_mode=True,
        allow_registration=False,
    )
    assert settings.dict(exclude_unset=True) == {
        "maintenance_mode": True,
        "allow_registration": False,
    }
    try:
        AdminSettingsUpdate(unknown=True)
    except ValidationError:
        pass
    else:
        raise AssertionError("Unsupported setting was accepted")


def test_admin_applications_preserves_user_id_while_sanitizing_record():
    users = {}
    index_safe_user(users, {
        "_id": "user-1",
        "name": "Applicant",
        "passwordHash": "must-not-be-exposed",
    })

    assert users == {"user-1": {"id": "user-1", "name": "Applicant"}}
