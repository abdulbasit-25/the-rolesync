import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    mongodb_uri: str = os.getenv("MONGODB_URI", "")
    mongodb_database: str = os.getenv("MONGODB_DATABASE", "careermatch")
    jooble_api_key: str = os.getenv("JOOBLE_API_KEY", "")
    session_secret: str = os.getenv("SESSION_SECRET", "")
    admin_email: str = os.getenv("ADMIN_EMAIL", "").lower()
    frontend_origin: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    cookie_secure: bool = os.getenv("COOKIE_SECURE", "false").lower() == "true"
    session_days: int = int(os.getenv("SESSION_DAYS", "7"))


settings = Settings()

