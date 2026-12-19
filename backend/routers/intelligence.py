from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status

from ..database import db
from ..dependencies import require_role
from ..intelligence import (
    compare_resume_versions,
    extract_job_intelligence,
    gap_analysis,
    generate_interview_questions,
)
from ..schemas import (
    GapAnalysisCreate,
    InterviewAnswerCreate,
    InterviewCreate,
    JobIntelligenceCreate,
    MilestoneUpdate,
    ResumeComparisonCreate,
    RoadmapCreate,
)

router = APIRouter(prefix="/api/career-profiles", tags=["career intelligence"])


def public(document):
    document["id"] = str(document.pop("_id"))
    return document


async def owned_profile(profile_id, user):
    profile = await db().career_profiles.find_one(
        {"_id": profile_id, "userId": user["_id"]}
    )
    if not profile:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Career profile not found")
    return profile


async def active_resume(profile_id, user, resume_version_id=None):
    query = {"profileId": profile_id, "userId": user["_id"]}
    if resume_version_id:
        query["_id"] = resume_version_id
    else:
        query["isActive"] = True
    return await db().resume_versions.find_one(query)


@router.post("/{profile_id}/gap-analysis", status_code=201)
async def create_gap_analysis(
    profile_id: str,
    payload: GapAnalysisCreate,
    user=Depends(require_role("job_seeker")),
):
    profile = await owned_profile(profile_id, user)
    resume = await active_resume(profile_id, user, payload.resume_version_id)
    result = gap_analysis(
        profile,
        resume.get("extractedText", "") if resume else "",
        payload.job_description,
        payload.compatibility_score,
    )
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "resumeVersionId": resume["_id"] if resume else None,
        "jobTitle": payload.job_title,
        "companyName": payload.company_name,
        "jobDescription": payload.job_description,
        "result": result,
        "createdAt": now,
    }
    await db().career_gap_analyses.insert_one(record)
    return public(record)


@router.post("/{profile_id}/roadmaps", status_code=201)
async def create_roadmap(
    profile_id: str,
    payload: RoadmapCreate,
    user=Depends(require_role("job_seeker")),
):
    profile = await owned_profile(profile_id, user)
    gap = None
    if payload.gap_analysis_id:
        gap = await db().career_gap_analyses.find_one(
            {
                "_id": payload.gap_analysis_id,
                "profileId": profile_id,
                "userId": user["_id"],
            }
        )
        if not gap:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Gap analysis not found")
    if gap:
        result = gap["result"]
    else:
        resume = await active_resume(profile_id, user)
        result = gap_analysis(
            profile,
            resume.get("extractedText", "") if resume else "",
            payload.job_description or payload.target_role,
        )
    milestones = []
    recommendations = result.get("recommendations", [])
    for index, recommendation in enumerate(recommendations[:8]):
        milestones.append({
            "_id": uuid4().hex,
            "title": f"Build {recommendation['skill']} evidence",
            "description": recommendation["learningAction"],
            "requiredSkill": recommendation["skill"],
            "reason": recommendation["whyItMatters"],
            "learningObjectives": [f"Understand {recommendation['skill']} fundamentals"],
            "resourceCategories": ["official documentation", "structured course"],
            "practicalExercise": recommendation["learningAction"],
            "suggestedProject": recommendation["project"],
            "priority": "high" if recommendation["mandatory"] else "medium",
            "estimatedEffort": "2-4 weeks",
            "completed": False,
            "completedAt": None,
            "notes": "",
            "order": index,
        })
    if not milestones:
        milestones.append({
            "_id": uuid4().hex,
            "title": "Build role-specific portfolio evidence",
            "description": "Create a concrete project that demonstrates the target role.",
            "requiredSkill": "",
            "reason": "No explicit missing skill was extracted.",
            "learningObjectives": ["Document the project", "Explain your decisions"],
            "resourceCategories": ["project documentation"],
            "practicalExercise": "Build and document a role-specific project.",
            "suggestedProject": "A portfolio project for " + payload.target_role,
            "priority": "medium",
            "estimatedEffort": "2-4 weeks",
            "completed": False,
            "completedAt": None,
            "notes": "",
            "order": 0,
        })
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "targetRole": payload.target_role,
        "gapAnalysisId": payload.gap_analysis_id,
        "milestones": milestones,
        "createdAt": now,
        "updatedAt": now,
    }
    await db().career_roadmaps.insert_one(record)
    return public(record)


@router.get("/{profile_id}/roadmaps")
async def list_roadmaps(
    profile_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    cursor = db().career_roadmaps.find(
        {"profileId": profile_id, "userId": user["_id"]}
    ).sort("createdAt", -1)
    return {"roadmaps": [public(item) async for item in cursor]}


@router.patch("/{profile_id}/roadmaps/{roadmap_id}/milestones/{milestone_id}")
async def update_milestone(
    profile_id: str,
    roadmap_id: str,
    milestone_id: str,
    payload: MilestoneUpdate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    roadmap = await db().career_roadmaps.find_one(
        {"_id": roadmap_id, "profileId": profile_id, "userId": user["_id"]}
    )
    if not roadmap:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Roadmap not found")
    milestone = next(
        (item for item in roadmap["milestones"] if item["_id"] == milestone_id),
        None,
    )
    if not milestone:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Milestone not found")
    updates = payload.dict(exclude_unset=True)
    field_map = {
        "required_skill": "requiredSkill",
        "practical_exercise": "practicalExercise",
        "suggested_project": "suggestedProject",
        "estimated_effort": "estimatedEffort",
    }
    updates = {field_map.get(key, key): value for key, value in updates.items()}
    if "completed" in updates:
        milestone["completedAt"] = (
            datetime.now(timezone.utc) if updates["completed"] else None
        )
    milestone.update(updates)
    await db().career_roadmaps.update_one(
        {"_id": roadmap_id},
        {
            "$set": {
                "milestones": roadmap["milestones"],
                "updatedAt": datetime.now(timezone.utc),
            }
        },
    )
    return {"ok": True}


@router.post("/{profile_id}/resume-comparison", status_code=201)
async def compare_versions(
    profile_id: str,
    payload: ResumeComparisonCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    versions = await db().resume_versions.find(
        {
            "_id": {"$in": [payload.version_a_id, payload.version_b_id]},
            "profileId": profile_id,
            "userId": user["_id"],
        }
    ).to_list(length=2)
    by_id = {item["_id"]: item for item in versions}
    if len(by_id) != 2:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Resume version not found")
    result = compare_resume_versions(
        by_id[payload.version_a_id]["extractedText"],
        by_id[payload.version_b_id]["extractedText"],
        payload.job_description,
    )
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "versionAId": payload.version_a_id,
        "versionBId": payload.version_b_id,
        "jobTitle": payload.job_title,
        "jobDescription": payload.job_description,
        "result": result,
        "createdAt": now,
    }
    await db().resume_comparisons.insert_one(record)
    return public(record)


@router.post("/{profile_id}/job-intelligence", status_code=201)
async def analyze_job_description(
    profile_id: str,
    payload: JobIntelligenceCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    result = extract_job_intelligence(payload.job_description)
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["_id"],
        "profileId": profile_id,
        "jobTitle": payload.job_title,
        "companyName": payload.company_name,
        "location": payload.location,
        "originalUrl": str(payload.original_url) if payload.original_url else None,
        "jobDescription": payload.job_description,
        "result": result,
        "createdAt": now,
    }
    if payload.save:
        await db().job_description_analyses.insert_one(record)
    return public(record)


@router.get("/{profile_id}/application-analytics")
async def application_analytics(
    profile_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    cursor = db().applications.find(
        {"profileId": profile_id, "userId": user["_id"]}
    )
    applications = [item async for item in cursor]
    status_counts = {}
    source_counts = {}
    compatibility_ranges = {"0-49": 0, "50-74": 0, "75-100": 0}
    companies = {}
    roles = {}
    resume_versions = {}
    missing_skills = {}
    for item in applications:
        status_counts[item.get("status", "unknown")] = (
            status_counts.get(item.get("status", "unknown"), 0) + 1
        )
        source = item.get("applicationSource", "platform")
        source_counts[source] = source_counts.get(source, 0) + 1
        score = item.get("compatibilityScore")
        if score is not None:
            bucket = "0-49" if score < 50 else "50-74" if score < 75 else "75-100"
            compatibility_ranges[bucket] += 1
        snapshot = item.get("jobSnapshot", {})
        if not snapshot and item.get("jobId"):
            job = await db().jobs.find_one({"_id": item["jobId"]})
            snapshot = job or {}
        company = snapshot.get("company")
        if company:
            companies[company] = companies.get(company, 0) + 1
        title = snapshot.get("title")
        if title:
            roles[title] = roles.get(title, 0) + 1
        resume_id = item.get("resumeVersionId")
        if resume_id:
            resume_versions[resume_id] = resume_versions.get(resume_id, 0) + 1
        for skill in snapshot.get("missingSkills", []):
            missing_skills[skill] = missing_skills.get(skill, 0) + 1
    total = len(applications)
    interview_count = status_counts.get("interview", 0)
    rejected_count = status_counts.get("rejected", 0)
    return {
        "total": total,
        "statusCounts": status_counts,
        "sourceCounts": source_counts,
        "interviewRate": round(interview_count / total * 100) if total else 0,
        "rejectionRate": round(rejected_count / total * 100) if total else 0,
        "compatibilityRanges": compatibility_ranges,
        "companies": companies,
        "roles": roles,
        "resumeVersions": resume_versions,
        "missingSkills": missing_skills,
        "sampleSizeWarning": (
            "Small sample; percentages are descriptive."
            if total < 10
            else None
        ),
    }


@router.post("/{profile_id}/interviews", status_code=201)
async def create_interview(
    profile_id: str,
    payload: InterviewCreate,
    user=Depends(require_role("job_seeker")),
):
    profile = await owned_profile(profile_id, user)
    resume = await active_resume(profile_id, user, payload.resume_version_id)
    questions = generate_interview_questions(
        profile,
        resume.get("extractedText", "") if resume else "",
        payload.job_description,
    )
    now = datetime.now(timezone.utc)
    record = {
        "_id": uuid4().hex,
        "userId": user["__id"],
        "profileId": profile_id,
        "resumeVersionId": resume["_id"] if resume else None,
        "jobTitle": payload.job_title,
        "jobDescription": payload.job_description,
        "questions": [
            {**question, "id": uuid4().hex, "answer": "", "feedback": None}
            for question in questions
        ],
        "status": "in_progress",
        "createdAt": now,
        "updatedAt": now,
    }
    await db().interview_sessions.insert_one(record)
    return public(record)


@router.get("/{profile_id}/interviews/{session_id}")
async def get_interview(
    profile_id: str,
    session_id: str,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    session = await db().interview_sessions.find_one(
        {"_id": session_id, "profileId": profile_id, "userId": user["_id"]}
    )
    if not session:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Interview session not found")
    return public(session)


@router.post("/{profile_id}/interviews/{session_id}/answers")
async def submit_answer(
    profile_id: str,
    session_id: str,
    payload: InterviewAnswerCreate,
    user=Depends(require_role("job_seeker")),
):
    await owned_profile(profile_id, user)
    session = await db().interview_sessions.find_one(
        {"_id": session_id, "profileId": profile_id, "userId": user["_id"]}
    )
    if not session:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Interview session not found")
    question = next(
        (item for item in session["questions"] if item["id"] == payload.question_id),
        None,
    )
    if not question:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Question not found")
    words = len(payload.answer.split())
    feedback = {
        "strengths": ["A direct answer was provided."],
        "improvements": [],
        "summary": "Deterministic feedback based on answer length and structure.",
    }
    if words < 30:
        feedback["improvements"].append(
            "Add more context, a concrete example, and a measurable result."
        )
    if not any(term in payload.answer.lower() for term in ("because", "result", "example")):
        feedback["improvements"].append(
            "Explain why you chose your approach and include a result."
        )
    question["answer"] = payload.answer
    question["feedback"] = feedback
    await db().interview_sessions.update_one(
        {"_id": session_id},
        {"$set": {
            "questions": session["questions"],
            "updatedAt": datetime.now(timezone.utc),
        }},
    )
    return {"feedback": feedback}
