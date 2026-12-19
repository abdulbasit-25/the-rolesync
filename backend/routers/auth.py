from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Response, status
from pymongo.errors import DuplicateKeyError

from ..config import settings
from ..database import db
from ..schemas import LoginRequest, RegisterRequest, UserOut
from ..security import create_session, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])


def user_out(user) -> UserOut:
    return UserOut(
        id=str(user["_id"]),
        name=user["name"],
        email=user["email"],
        role=user["role"],
        account_status=user.get("accountStatus", "active"),
        created_at=user["createdAt"],
    )


@router.post("/register", response_model=UserOut, status_code=201)
async def register(payload: RegisterRequest, response: Response):
    now = datetime.now(timezone.utc)
    email = str(payload.email).lower()
    user = {
        "_id": uuid4().hex,
        "name": payload.name.strip(),
        "email": email,
        "passwordHash": hash_password(payload.password),
        "role": payload.role,
        "accountStatus": "active",
        "emailVerified": False,
        "createdAt": now,
        "updatedAt": now,
    }
    try:
        await db().users.insert_one(user)
        if payload.role == "recruiter":
            await db().recruiter_profiles.insert_one({
                "_id": uuid4().hex,
                "userId": user["_id"],
                "companyName": payload.company_name,
                "companyWebsite": payload.company_website,
                "companyDescription": payload.company_description,
                "verificationStatus": "pending",
                "createdAt": now,
                "updatedAt": now,
            })
        else:
            await db().job_seeker_profiles.insert_one({
                "_id": uuid4().hex,
                "userId": user["_id"],
                "skills": [],
                "education": [],
                "experience": [],
                "projects": [],
                "createdAt": now,
                "updatedAt": now,
            })
            await db().career_profiles.insert_one({
                "_id": uuid4().hex,
                "userId": user["_id"],
                "name": user["name"],
                "headline": None,
                "location": None,
                "email": user["email"],
                "linkedinUrl": None,
                "portfolioUrl": None,
                "githubUrl": None,
                "skills": [],
                "education": [],
                "experience": [],
                "projects": [],
                "certifications": [],
                "careerPreferences": {},
                "status": "active",
                "createdAt": now,
                "updatedAt": now,
            })
    except DuplicateKeyError:
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    response.set_cookie(
        "session", create_session(user["_id"], user["role"]),
        httponly=True, secure=settings.cookie_secure, samesite="lax",
        max_age=settings.session_days * 86400,
    )
    return user_out(user)


@router.post("/login", response_model=UserOut)
async def login(payload: LoginRequest, response: Response):
    user = await db().users.find_one({"email": str(payload.email).lower()})
    if not user or not verify_password(payload.password, user["passwordHash"]):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    if user.get("accountStatus") != "active":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Account suspended")
    response.set_cookie(
        "session", create_session(str(user["_id"]), user["role"]),
        httponly=True, secure=settings.cookie_secure, samesite="lax",
        max_age=settings.session_days * 86400,
    )
    return user_out(user)


@router.post("/logout")
async def logout(response: Response):
    response.delete_cookie("session")
    return {"ok": True}

