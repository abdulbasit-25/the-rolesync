from pydantic import ValidationError

from backend.routers.admin import pagination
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
