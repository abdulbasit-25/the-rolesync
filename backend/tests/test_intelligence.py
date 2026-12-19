from backend.intelligence import (
    compare_resume_versions,
    extract_job_intelligence,
    gap_analysis,
    generate_interview_questions,
)


def test_gap_analysis_uses_actual_requirements():
    profile = {
        "skills": ["Python", "SQL"],
        "education": [],
        "experience": [],
    }
    result = gap_analysis(
        profile,
        "Python and SQL experience",
        "Requirements: Python, SQL, Docker. 3 years of experience.",
    )
    assert "Docker" in result["missingSkills"]
    assert "Python" in result["matchingSkills"]
    assert result["experienceGap"]["requiredYears"] == 3


def test_job_intelligence_distinguishes_preferred_skills():
    result = extract_job_intelligence(
        "Requirements:\nPython, Docker\n"
        "Preferred qualifications:\nKubernetes"
    )
    assert "Python" in result["requiredSkills"]
    assert "Kubernetes" in result["preferredSkills"]


def test_resume_comparison_uses_the_same_job_description():
    result = compare_resume_versions(
        "Python",
        "Python Docker",
        "Requirements: Python, Docker",
    )
    assert result["skillsAdded"] == ["Docker"]
    assert result["compatibilityA"] == 50
    assert result["compatibilityB"] == 100


def test_interview_questions_are_based_on_available_profile_data():
    questions = generate_interview_questions(
        {
            "skills": ["React"],
            "projects": [{"title": "Portfolio"}],
            "experience": [{"company": "Acme"}],
        },
        "React",
        "Requirements: React",
    )
    assert len(questions) == 6
    assert "Portfolio" in questions[2]["question"]
