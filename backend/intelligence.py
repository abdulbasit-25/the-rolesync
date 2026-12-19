import re
from collections import Counter


SKILL_TERMS = [
    "Python", "Java", "C++", "C#", "SQL", "NoSQL", "AWS", "Azure", "GCP",
    "Docker", "Kubernetes", "React", "Node.js", "Django", "Flask", "FastAPI",
    "TensorFlow", "PyTorch", "Keras", "Spark", "Hadoop", "Kafka", "Redis",
    "MongoDB", "PostgreSQL", "MySQL", "Oracle", "Git", "Linux", "REST",
    "GraphQL", "Microservices", "Agile", "Scrum", "Machine Learning",
    "Deep Learning", "NLP", "LLM", "CI/CD", "Terraform", "Jenkins",
    "JavaScript", "TypeScript", "HTML", "CSS", "Figma", "UX", "UI",
    "Excel", "Power BI", "Tableau", "Salesforce", "SEO", "Communication",
    "Leadership", "Project management", "Data analysis", "Accounting",
    "Sales", "Customer service", "Product design", "User research",
    "Prototyping", "Wireframing",
]


def escape(value):
    return re.escape(value)


def skill_pattern(term):
    lower = term.lower()
    if term == "Node.js":
        return r"node(?:\.js|js)?"
    if term == "PostgreSQL":
        return r"postgres(?:ql)?"
    if term == "React":
        return r"react(?:\.js|js)?"
    return escape(lower)


def extract_skills(text):
    return [
        term
        for term in SKILL_TERMS
        if re.search(
            r"(^|[^a-z0-9])" + skill_pattern(term) + r"(?![a-z0-9])",
            text,
            re.IGNORECASE,
        )
    ]


def extract_years(text):
    matches = re.findall(
        r"(\d+(?:\.\d+)?)\s*(?:\+)?\s*(?:years?|yrs?)\b",
        text,
        re.IGNORECASE,
    )
    return max(map(float, matches)) if matches else None


def extract_education(text):
    terms = re.findall(
        r"\b(bachelor(?:'s)?|master(?:'s)?|bsc|msc|mba|phd|doctorate)\b",
        text,
        re.IGNORECASE,
    )
    return [term.lower() for term in terms]


def section_text(text, headings):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    starts = []
    for index, line in enumerate(lines):
        for heading in headings:
            if re.match(rf"^{escape(heading)}\s*:?[ \-]*$", line, re.IGNORECASE):
                starts.append(index)
    if not starts:
        return ""
    start = starts[0]
    for index in range(start + 1, len(lines)):
        if re.match(
            r"^(requirements?|required qualifications?|preferred qualifications?|responsibilities|education|experience)\s*:?[ \-]*$",
            lines[index],
            re.IGNORECASE,
        ):
            return "\n".join(lines[start + 1:index])
    return "\n".join(lines[start + 1:])


def extract_job_intelligence(text):
    required_text = section_text(
        text,
        ["requirements", "required qualifications", "must have", "required skills"],
    )
    preferred_text = section_text(
        text,
        ["preferred qualifications", "nice to have", "preferred skills"],
    )
    required_skills = extract_skills(required_text or text)
    preferred_skills = [
        skill for skill in extract_skills(preferred_text)
        if skill not in required_skills
    ]
    responsibilities = section_text(text, ["responsibilities", "what you'll do"])
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    company_match = re.search(
        r"(?:company|employer)\s*[:\-]\s*(.+)", text, re.IGNORECASE
    )
    location_match = re.search(
        r"location\s*[:\-]\s*(.+)", text, re.IGNORECASE
    )
    employment_match = re.search(
        r"\b(full[- ]time|part[- ]time|contract|internship|temporary)\b",
        text,
        re.IGNORECASE,
    )
    return {
        "jobTitle": lines[0] if lines else "",
        "companyName": company_match.group(1).strip() if company_match else "",
        "location": location_match.group(1).strip() if location_match else "",
        "employmentType": (
            employment_match.group(1).lower().replace(" ", "-")
            if employment_match
            else ""
        ),
        "requiredSkills": required_skills,
        "preferredSkills": preferred_skills,
        "experienceYears": extract_years(text),
        "education": extract_education(text),
        "responsibilities": [
            line for line in responsibilities.splitlines() if line.strip()
        ],
        "technicalRequirements": extract_skills(text),
        "importantKeywords": list(Counter(
            re.findall(r"[a-z][a-z0-9+#./-]{2,}", text.lower())
        ).most_common(12)),
    }


def extract_section_lines(text, headings):
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    starts = [
        index
        for index, line in enumerate(lines)
        if any(
            re.match(rf"^{escape(heading)}\s*:?[ \-]*$", line, re.IGNORECASE)
            for heading in headings
        )
    ]
    if not starts:
        return []
    start = starts[0]
    result = []
    for line in lines[start + 1:]:
        if re.match(
            r"^(experience|work experience|education|academic background|projects|project experience|certifications|skills|technical skills)\s*:?[ \-]*$",
            line,
            re.IGNORECASE,
        ):
            break
        result.append(line)
    return result


def profile_skills(profile, resume_text=""):
    values = set(profile.get("skills", []))
    values.update(extract_skills(resume_text))
    return sorted(values)


def profile_experience_years(profile):
    years = []
    for item in profile.get("experience", []):
        text = " ".join(str(value) for value in item.values())
        found = extract_years(text)
        if found is not None:
            years.append(found)
    return max(years) if years else None


def gap_analysis(profile, resume_text, job_text, model_score=None):
    intelligence = extract_job_intelligence(job_text)
    candidate_skills = set(profile_skills(profile, resume_text))
    required = set(intelligence["requiredSkills"])
    preferred = set(intelligence["preferredSkills"])
    matched = sorted(required & candidate_skills)
    missing = sorted(required - candidate_skills)
    preferred_matched = sorted(preferred & candidate_skills)
    preferred_missing = sorted(preferred - candidate_skills)
    partial = sorted(
        skill
        for skill in required
        if skill not in candidate_skills
        and any(
            re.search(rf"\b{re.escape(skill.lower()[:4])}", candidate.lower())
            for candidate in candidate_skills
        )
    )
    required_years = intelligence["experienceYears"]
    candidate_years = profile_experience_years(profile)
    experience_score = 100
    if required_years is not None:
        if candidate_years is None:
            experience_score = 50
        else:
            experience_score = min(100, round(candidate_years / required_years * 100))
    education_score = 100
    if intelligence["education"]:
        candidate_education = " ".join(
            str(value)
            for item in profile.get("education", [])
            for value in item.values()
        ).lower()
        education_score = (
            100
            if all(term in candidate_education for term in intelligence["education"])
            else 50
        )
    skill_score = (
        round(len(matched) / len(required) * 100) if required else 100
    )
    requirement_coverage = (
        round((len(matched) + len(preferred_matched)) /
              (len(required) + len(preferred)) * 100)
        if required or preferred
        else 100
    )
    if model_score is None:
        overall = round(
            skill_score * 0.60
            + experience_score * 0.25
            + education_score * 0.15
        )
    else:
        overall = round(float(model_score))
    return {
        "overallCompatibility": overall,
        "breakdown": {
            "skillsCompatibility": skill_score,
            "experienceCompatibility": experience_score,
            "educationCompatibility": education_score,
            "requirementCoverage": requirement_coverage,
        },
        "matchingSkills": matched,
        "missingSkills": missing,
        "partiallyMatchingSkills": partial,
        "preferredMatchedSkills": preferred_matched,
        "preferredMissingSkills": preferred_missing,
        "experienceGap": {
            "requiredYears": required_years,
            "candidateYears": candidate_years,
            "status": (
                "met"
                if required_years is None
                or candidate_years is not None
                and candidate_years >= required_years
                else "gap"
            ),
        },
        "educationGap": {
            "required": intelligence["education"],
            "status": "met" if education_score == 100 else "gap",
        },
        "technicalRequirements": intelligence["technicalRequirements"],
        "recommendations": [
            {
                "skill": skill,
                "mandatory": skill in required,
                "whyItMatters": f"{skill} is listed as a role requirement.",
                "learningAction": f"Study {skill} fundamentals and build a focused exercise.",
                "project": f"Build a small project demonstrating {skill}.",
            }
            for skill in missing + preferred_missing
        ],
        "method": {
            "model": "deterministic gap engine",
            "overallScore": (
                "provided existing model score"
                if model_score is not None
                else "60% skills + 25% experience + 15% education"
            ),
        },
    }


def compare_resume_versions(a_text, b_text, job_text):
    a_skills = set(extract_skills(a_text))
    b_skills = set(extract_skills(b_text))
    required = set(extract_job_intelligence(job_text)["requiredSkills"])
    a_score = round(len(a_skills & required) / len(required) * 100) if required else 100
    b_score = round(len(b_skills & required) / len(required) * 100) if required else 100
    a_education = set(extract_section_lines(
        a_text, ["education", "academic background"]
    ))
    b_education = set(extract_section_lines(
        b_text, ["education", "academic background"]
    ))
    a_experience = set(extract_section_lines(
        a_text, ["experience", "work experience", "employment"]
    ))
    b_experience = set(extract_section_lines(
        b_text, ["experience", "work experience", "employment"]
    ))
    a_projects = set(extract_section_lines(
        a_text, ["projects", "project experience"]
    ))
    b_projects = set(extract_section_lines(
        b_text, ["projects", "project experience"]
    ))
    return {
        "skillsAdded": sorted(b_skills - a_skills),
        "skillsRemoved": sorted(a_skills - b_skills),
        "compatibilityA": a_score,
        "compatibilityB": b_score,
        "compatibilityChange": b_score - a_score,
        "detectedSkillsA": sorted(a_skills),
        "detectedSkillsB": sorted(b_skills),
        "missingRequirementsA": sorted(required - a_skills),
        "missingRequirementsB": sorted(required - b_skills),
        "educationAdded": sorted(b_education - a_education),
        "educationRemoved": sorted(a_education - b_education),
        "experienceAdded": sorted(b_experience - a_experience),
        "experienceRemoved": sorted(a_experience - b_experience),
        "projectsAdded": sorted(b_projects - a_projects),
        "projectsRemoved": sorted(a_projects - b_projects),
        "method": "same deterministic requirement-coverage formula",
    }


def generate_interview_questions(profile, resume_text, job_text):
    skills = profile_skills(profile, resume_text)
    job_skills = extract_job_intelligence(job_text)["requiredSkills"]
    projects = profile.get("projects", [])
    experience = profile.get("experience", [])
    questions = [
        {
            "category": "Technical",
            "question": f"Explain your approach to {job_skills[0]}." if job_skills else "Explain your strongest technical skill.",
            "suggestedPoints": [f"Use a real example from your resume involving {skills[0]}." if skills else "Provide a concrete example."],
        },
        {
            "category": "Conceptual",
            "question": f"What tradeoffs should a team consider when using {job_skills[0]}?" if job_skills else "What tradeoffs matter in your strongest technical area?",
            "suggestedPoints": ["Explain alternatives and the context that determines the choice."],
        },
        {
            "category": "Project-based",
            "question": f"Walk through your {projects[0].get('title', 'project')} project." if projects else "Describe a project that demonstrates your target-role skills.",
            "suggestedPoints": ["Architecture", "Your role", "Challenge", "Result"],
        },
        {
            "category": "Experience-based",
            "question": f"Describe a challenge at {experience[0].get('company', 'your previous employer')}." if experience else "Describe a professional challenge and your response.",
            "suggestedPoints": ["Situation", "Action", "Result"],
        },
        {
            "category": "Scenario-based",
            "question": f"How would you respond if a {job_skills[0]} implementation failed?" if job_skills else "How would you respond to a production issue?",
            "suggestedPoints": ["Diagnose", "Contain", "Communicate", "Prevent recurrence"],
        },
        {
            "category": "Behavioral",
            "question": "Tell me about a time you had to learn a new skill quickly.",
            "suggestedPoints": ["Use a real example from your resume; add context if not listed."],
        },
    ]
    return questions
