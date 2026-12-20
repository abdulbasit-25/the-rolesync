from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, EmailStr, Field, HttpUrl, validator


Role = Literal["job_seeker", "recruiter", "admin"]


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    confirm_password: str
    role: Literal["job_seeker", "recruiter"]
    company_name: str | None = Field(default=None, max_length=120)
    company_website: str | None = Field(default=None, max_length=255)
    company_description: str | None = Field(default=None, max_length=2000)

    @validator("confirm_password")
    def passwords_match(cls, value, values):
        if value != values.get("password"):
            raise ValueError("Passwords do not match")
        return value

    @validator("company_name")
    def recruiter_company(cls, value, values):
        if values.get("role") == "recruiter" and not value:
            raise ValueError("Company name is required for recruiters")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    id: str
    name: str
    email: EmailStr
    role: Role
    account_status: Literal["active", "suspended"] = "active"
    created_at: datetime


class ProfileUpdate(BaseModel):
    phone: str | None = None
    location: str | None = None
    headline: str | None = None
    bio: str | None = None
    skills: list[str] = []
    education: list[dict] = []
    experience: list[dict] = []
    projects: list[dict] = []
    resume: dict | None = None


class JobCreate(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    description: str = Field(min_length=10, max_length=20000)
    location: str = Field(min_length=1, max_length=160)
    employment_type: Literal[
        "full_time", "part_time", "contract", "internship", "temporary"
    ] = "full_time"
    experience_level: Literal["any", "entry", "mid", "senior", "lead"] = "any"
    required_skills: list[str] = []
    preferred_skills: list[str] = []
    salary: str | None = None
    application_url: HttpUrl | None = None
    application_instructions: str | None = None
    application_deadline: datetime | None = None
    remote_mode: Literal["on_site", "hybrid", "remote"] = "on_site"
    status: Literal["draft", "published", "closed"] = "published"


class JobUpdate(JobCreate):
    status: Literal["draft", "published", "paused", "closed"] = "published"


class JobStatusUpdate(BaseModel):
    status: Literal["draft", "published", "paused", "closed"]


class ApplicationUpdate(BaseModel):
    status: Literal["withdrawn"]
    notes: str | None = Field(default=None, max_length=5000)


class RecruiterInterviewCreate(BaseModel):
    application_id: str = Field(min_length=1)
    scheduled_at: datetime
    interview_type: Literal["phone", "video", "onsite", "assessment"] = "video"
    meeting_location: str | None = Field(default=None, max_length=500)
    meeting_link: HttpUrl | None = None
    interviewer_name: str | None = Field(default=None, max_length=120)
    interviewer_email: EmailStr | None = None
    notes: str | None = Field(default=None, max_length=5000)

    @validator("scheduled_at")
    def scheduled_at_must_be_future(cls, value):
        candidate = value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
        if candidate <= datetime.now(timezone.utc):
            raise ValueError("Interview date and time must be in the future")
        return value


class RecruiterApplicationUpdate(BaseModel):
    status: Literal[
        "applied", "under_review", "shortlisted", "interview",
        "offered", "offer", "hired", "accepted", "rejected", "withdrawn",
    ]
    notes: str | None = Field(default=None, max_length=5000)


class RecruiterInterviewUpdate(BaseModel):
    scheduled_at: datetime | None = None
    interview_type: Literal["phone", "video", "onsite", "assessment"] | None = None
    meeting_location: str | None = Field(default=None, max_length=500)
    meeting_link: HttpUrl | None = None
    interviewer_name: str | None = Field(default=None, max_length=120)
    interviewer_email: EmailStr | None = None
    notes: str | None = Field(default=None, max_length=5000)
    status: Literal["scheduled", "completed", "cancelled", "rescheduled"] | None = None

    @validator("scheduled_at")
    def scheduled_at_must_be_future(cls, value):
        if value is None:
            return value
        candidate = value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value
        if candidate <= datetime.now(timezone.utc):
            raise ValueError("Interview date and time must be in the future")
        return value


class RecruiterCompanyUpdate(BaseModel):
    companyName: str | None = Field(default=None, max_length=120)
    companyDescription: str | None = Field(default=None, max_length=5000)
    companyWebsite: HttpUrl | None = None
    industry: str | None = Field(default=None, max_length=120)
    location: str | None = Field(default=None, max_length=160)
    companySize: str | None = Field(default=None, max_length=80)
    contactEmail: EmailStr | None = None
    contactPhone: str | None = Field(default=None, max_length=40)

    class Config:
        extra = "forbid"


class CareerProfileCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    headline: str | None = Field(default=None, max_length=160)
    location: str | None = Field(default=None, max_length=160)
    email: EmailStr | None = None
    linkedin_url: HttpUrl | None = None
    portfolio_url: HttpUrl | None = None
    github_url: HttpUrl | None = None
    skills: list[str] = []
    education: list[dict] = []
    experience: list[dict] = []
    projects: list[dict] = []
    certifications: list[dict] = []
    career_preferences: dict = {}


class CareerProfileUpdate(CareerProfileCreate):
    name: str | None = Field(default=None, min_length=1, max_length=100)


class ResumeVersionCreate(BaseModel):
    file_name: str = Field(min_length=1, max_length=255)
    extracted_text: str = Field(min_length=1)
    version_label: str | None = Field(default=None, max_length=80)
    file_url: str | None = Field(default=None, max_length=2048)
    source: Literal["upload", "manual"] = "upload"
    activate: bool = True


class AnalysisCreate(BaseModel):
    resume_version_id: str | None = None
    job_title: str = Field(min_length=1, max_length=160)
    company_name: str | None = Field(default=None, max_length=160)
    job_description: str = Field(min_length=1, max_length=20000)
    compatibility_score: float | None = Field(default=None, ge=0, le=100)
    model_confidence: float | None = Field(default=None, ge=0, le=100)
    detected_skills: list[str] = []
    matched_skills: list[str] = []
    missing_skills: list[str] = []
    result: dict = {}
    model_metadata: dict = {}
    created_at: datetime | None = None


class SavedJobCreate(BaseModel):
    job_id: str | None = None
    source: Literal["jooble", "recruiter"] = "jooble"
    job_snapshot: dict = {}
    status: Literal["Saved", "Planning to Apply", "Applied", "Interview", "Rejected", "Offer"] = "Saved"


class SavedJobUpdate(BaseModel):
    status: Literal["Saved", "Planning to Apply", "Applied", "Interview", "Rejected", "Offer"]


class ExternalApplicationCreate(BaseModel):
    job_id: str | None = None
    external_url: HttpUrl
    job_snapshot: dict = {}
    applied_at: datetime | None = None
    resume_version_id: str | None = None
    compatibility_score: float | None = Field(default=None, ge=0, le=100)


class GapAnalysisCreate(BaseModel):
    job_description: str = Field(min_length=10, max_length=20000)
    job_title: str | None = Field(default=None, max_length=160)
    company_name: str | None = Field(default=None, max_length=160)
    resume_version_id: str | None = None
    compatibility_score: float | None = Field(default=None, ge=0, le=100)


class RoadmapCreate(BaseModel):
    target_role: str = Field(min_length=2, max_length=160)
    job_description: str | None = Field(default=None, max_length=20000)
    gap_analysis_id: str | None = None


class MilestoneUpdate(BaseModel):
    completed: bool | None = None
    title: str | None = Field(default=None, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    required_skill: str | None = Field(default=None, max_length=120)
    reason: str | None = Field(default=None, max_length=2000)
    practical_exercise: str | None = Field(default=None, max_length=2000)
    suggested_project: str | None = Field(default=None, max_length=2000)
    priority: Literal["low", "medium", "high"] | None = None
    estimated_effort: str | None = Field(default=None, max_length=120)
    notes: str | None = Field(default=None, max_length=2000)


class ResumeComparisonCreate(BaseModel):
    version_a_id: str
    version_b_id: str
    job_description: str = Field(min_length=10, max_length=20000)
    job_title: str | None = Field(default=None, max_length=160)


class JobIntelligenceCreate(BaseModel):
    job_description: str = Field(min_length=10, max_length=20000)
    job_title: str | None = Field(default=None, max_length=160)
    company_name: str | None = Field(default=None, max_length=160)
    location: str | None = Field(default=None, max_length=160)
    original_url: HttpUrl | None = None
    save: bool = False


class InterviewCreate(BaseModel):
    job_description: str = Field(min_length=10, max_length=20000)
    job_title: str | None = Field(default=None, max_length=160)
    resume_version_id: str | None = None


class InterviewAnswerCreate(BaseModel):
    question_id: str
    answer: str = Field(min_length=1, max_length=5000)


class AdminSettingsUpdate(BaseModel):
    maintenance_mode: bool | None = None
    allow_registration: bool | None = None
    allow_job_posting: bool | None = None

    class Config:
        extra = "forbid"

