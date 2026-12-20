import React, { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { analysisScoreLabel } from "./analysis-score";

const TABS = [
  "Gap Analysis",
  "Roadmap",
  "Resume Evolution",
  "Job Intelligence",
  "Applications",
  "Interview",
];

function ErrorState({ error }) {
  return error ? <p className="platform-error" role="alert">{error}</p> : null;
}

export function DashboardOverview({ profileId, onNavigate }) {
  const [profile, setProfile] = useState(null);
  const [versions, setVersions] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [roadmaps, setRoadmaps] = useState([]);
  const [savedJobs, setSavedJobs] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [sectionErrors, setSectionErrors] = useState({});
  const [sectionLoading, setSectionLoading] = useState({});
  const requestIdRef = useRef(0);

  const loadAll = useCallback(() => {
    const requestId = ++requestIdRef.current;
    if (!profileId) {
      setProfile(null);
      setVersions([]);
      setAnalyses([]);
      setRoadmaps([]);
      setSavedJobs([]);
      setAnalytics(null);
      return;
    }
    setSectionErrors({});
    const load = (name, request, apply) => {
      setSectionLoading((current) => ({ ...current, [name]: true }));
      request
        .then((value) => {
          if (requestId === requestIdRef.current) apply(value);
        })
        .catch((caught) => {
          if (requestId === requestIdRef.current) {
            setSectionErrors((current) => ({
              ...current,
              [name]: caught.message || "Could not load this section.",
            }));
          }
        })
        .finally(() => {
          if (requestId === requestIdRef.current) {
            setSectionLoading((current) => ({ ...current, [name]: false }));
          }
        });
    };
    load(
      "profile",
      api.careerProfiles(),
      (result) =>
        setProfile(
          (result.profiles || []).find((item) => item.id === profileId) || null,
        ),
    );
    load("resume", api.resumeVersions(profileId), (result) =>
      setVersions(result.versions || []),
    );
    load("analyses", api.analyses(profileId), (result) =>
      setAnalyses(result.analyses || []),
    );
    load("roadmaps", api.roadmaps(profileId), (result) =>
      setRoadmaps(result.roadmaps || []),
    );
    load("saved", api.savedJobsForProfile(profileId), (result) =>
      setSavedJobs(result.jobs || []),
    );
    load("applications", api.applicationAnalytics(profileId), setAnalytics);
  }, [profileId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const activeResume = versions.find((version) => version.isActive);
  const latestAnalysis = analyses[0];
  const completedMilestones = roadmaps.reduce(
    (sum, roadmap) =>
      sum +
      roadmap.milestones.filter((milestone) => milestone.completed).length,
    0,
  );
  const totalMilestones = roadmaps.reduce(
    (sum, roadmap) => sum + roadmap.milestones.length,
    0,
  );

  return (
    <div className="dashboard-overview">
      <section className="platform-panel">
        <span className="page-label">Career dashboard</span>
        <h1>{profile ? `Welcome back, ${profile.name}` : "Welcome to RoleSync"}</h1>
        <p>{profile ? profile.headline || "Your career workspace is ready." : "Create a career profile to begin."}</p>
        {Object.keys(sectionErrors).length > 0 && (
          <p className="platform-error" role="alert">
            One or more dashboard sections failed to load.
            <button className="secondary" onClick={loadAll}>Retry dashboard</button>
          </p>
        )}
      </section>
      <section className="platform-panel">
        <h2>Active career profile</h2>
        {profile ? (
          <div><b>{profile.name}</b><p>{profile.headline || "No professional headline yet."}</p></div>
        ) : (
          <div><p>No career profile selected.</p><button className="primary" onClick={() => onNavigate("career-profiles")}>Create career profile</button></div>
        )}
        {sectionLoading.profile && <p>Loading profile…</p>}
        {sectionErrors.profile && <p className="platform-error" role="alert">{sectionErrors.profile}</p>}
      </section>
      <section className="platform-panel">
        <h2>Current resume</h2>
        {activeResume ? (
          <div><b>{activeResume.fileName}</b><p>{new Date(activeResume.createdAt).toLocaleDateString()}</p></div>
        ) : (
          <div><p>No resume uploaded yet.</p><button className="primary" onClick={() => onNavigate("career-profiles")}>Upload resume</button></div>
        )}
        {sectionLoading.resume && <p>Loading resume…</p>}
        {sectionErrors.resume && <p className="platform-error" role="alert">{sectionErrors.resume}</p>}
      </section>
      <section className="platform-panel">
        <h2>Latest analysis</h2>
        {latestAnalysis ? (
          <div>
            <b>{latestAnalysis.jobTitle}</b>
            <p>
              {analysisScoreLabel(latestAnalysis)} ·{" "}
              {new Date(latestAnalysis.createdAt).toLocaleDateString()}
            </p>
          </div>
        ) : (
          <div><p>No analysis saved yet.</p><button className="primary" onClick={() => onNavigate("analyzer")}>Analyze a job</button></div>
        )}
        {sectionLoading.analyses && <p>Loading analyses…</p>}
        {sectionErrors.analyses && <p className="platform-error" role="alert">{sectionErrors.analyses}</p>}
      </section>
      <section className="platform-panel">
        <h2>Roadmap progress</h2>
        {totalMilestones ? (
          <p>{completedMilestones} of {totalMilestones} milestones completed.</p>
        ) : (
          <div><p>No career roadmap created.</p><button className="primary" onClick={() => onNavigate("roadmap")}>Create career roadmap</button></div>
        )}
        {sectionLoading.roadmaps && <p>Loading roadmap…</p>}
        {sectionErrors.roadmaps && <p className="platform-error" role="alert">{sectionErrors.roadmaps}</p>}
      </section>
      <section className="platform-panel">
        <h2>Recent activity</h2>
        <p>{analyses.length} saved analysis report(s).</p>
        <p>{savedJobs.length} saved job(s).</p>
        <p>{analytics ? `${analytics.total} application(s)` : "No application data."}</p>
        {sectionLoading.saved && <p>Loading saved jobs…</p>}
        {sectionErrors.saved && <p className="platform-error" role="alert">{sectionErrors.saved}</p>}
        {sectionLoading.applications && <p>Loading applications…</p>}
        {sectionErrors.applications && <p className="platform-error" role="alert">{sectionErrors.applications}</p>}
        {!savedJobs.length && (
          <button className="secondary" onClick={() => onNavigate("discover")}>Explore jobs</button>
        )}
      </section>
    </div>
  );
}

export function CareerIntelligence({
  profileId,
  initialTab = "Gap Analysis",
}) {
  const [tab, setTab] = useState(initialTab);
  const [versions, setVersions] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gap, setGap] = useState(null);
  const [gapForm, setGapForm] = useState({
    job_title: "",
    company_name: "",
    job_description: "",
  });
  const [roadmaps, setRoadmaps] = useState([]);
  const [roadmapForm, setRoadmapForm] = useState({
    target_role: "",
    job_description: "",
  });
  const [comparison, setComparison] = useState(null);
  const [comparisonForm, setComparisonForm] = useState({
    version_a_id: "",
    version_b_id: "",
    job_title: "",
    job_description: "",
  });
  const [jobInfo, setJobInfo] = useState(null);
  const [jobForm, setJobForm] = useState({
    job_title: "",
    company_name: "",
    location: "",
    original_url: "",
    job_description: "",
  });
  const [analytics, setAnalytics] = useState(null);
  const [interview, setInterview] = useState(null);
  const [answer, setAnswer] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [interviewForm, setInterviewForm] = useState({
    job_title: "",
    job_description: "",
  });

  useEffect(() => {
    if (!profileId) {
      setVersions([]);
      setRoadmaps([]);
      setAnalytics(null);
      return;
    }
    setError("");
    Promise.all([
      api.resumeVersions(profileId),
      api.roadmaps(profileId),
      api.applicationAnalytics(profileId),
    ])
      .then(([versionResult, roadmapResult, analyticsResult]) => {
        setVersions(versionResult.versions || []);
        setRoadmaps(roadmapResult.roadmaps || []);
        setAnalytics(analyticsResult);
      })
      .catch((caught) => setError(caught.message || "Could not load career intelligence."));
  }, [profileId]);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  function update(form, setForm, event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function runGap(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api.careerGapAnalysis(profileId, gapForm);
      setGap(created.result);
    } catch (caught) {
      setError(caught.message || "Could not run career gap analysis.");
    } finally {
      setBusy(false);
    }
  }

  async function createRoadmap(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api.createRoadmap(profileId, roadmapForm);
      setRoadmaps((current) => [created, ...current]);
    } catch (caught) {
      setError(caught.message || "Could not create a roadmap.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleMilestone(roadmapId, milestone) {
    setBusy(true);
    setError("");
    try {
      await api.updateMilestone(profileId, roadmapId, milestone._id, {
        completed: !milestone.completed,
      });
      setRoadmaps((current) =>
        current.map((roadmap) =>
          roadmap.id === roadmapId
            ? {
                ...roadmap,
                milestones: roadmap.milestones.map((item) =>
                  item._id === milestone._id
                    ? { ...item, completed: !item.completed }
                    : item,
                ),
              }
            : roadmap,
        ),
      );
    } catch (caught) {
      setError(caught.message || "Could not update this milestone.");
    } finally {
      setBusy(false);
    }
  }

  async function saveMilestoneNotes(roadmapId, milestone, notes) {
    setBusy(true);
    setError("");
    try {
      await api.updateMilestone(profileId, roadmapId, milestone._id, { notes });
    } catch (caught) {
      setError(caught.message || "Could not save milestone notes.");
    } finally {
      setBusy(false);
    }
  }

  async function compareVersions(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api.compareResumeVersions(profileId, comparisonForm);
      setComparison(created.result);
    } catch (caught) {
      setError(caught.message || "Could not compare resume versions.");
    } finally {
      setBusy(false);
    }
  }

  async function analyzeJob(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api.jobIntelligence(profileId, {
        ...jobForm,
        original_url: jobForm.original_url || null,
        save: true,
      });
      setJobInfo(created.result);
    } catch (caught) {
      setError(caught.message || "Could not analyze this job description.");
    } finally {
      setBusy(false);
    }
  }

  async function startInterview(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const created = await api.createInterview(profileId, interviewForm);
      setInterview(created);
      setQuestionIndex(0);
      setAnswer("");
    } catch (caught) {
      setError(caught.message || "Could not create an interview session.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer(event) {
    event.preventDefault();
    if (!interview || !answer.trim()) return;
    setBusy(true);
    setError("");
    try {
      const question = interview.questions[questionIndex];
      const result = await api.submitInterviewAnswer(profileId, interview.id, {
        question_id: question.id,
        answer,
      });
      setInterview((current) => ({
        ...current,
        questions: current.questions.map((item) =>
          item.id === question.id
            ? { ...item, answer, feedback: result.feedback }
            : item,
        ),
      }));
      setAnswer("");
    } catch (caught) {
      setError(caught.message || "Could not submit this answer.");
    } finally {
      setBusy(false);
    }
  }

  if (!profileId) {
    return (
      <section className="platform-panel">
        <h2>Career intelligence</h2>
        <p>Select or create a career profile to use V4 tools.</p>
      </section>
    );
  }

  return (
    <section className="platform-panel">
      <h2>Career intelligence</h2>
      <div className="platform-tabs">
        {TABS.map((item) => (
          <button
            key={item}
            className={tab === item ? "active" : ""}
            onClick={() => setTab(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <ErrorState error={error} />

      {tab === "Gap Analysis" && (
        <>
          <form className="platform-form" onSubmit={runGap}>
            <label>Job title<input name="job_title" value={gapForm.job_title} onChange={(e) => update(gapForm, setGapForm, e)} /></label>
            <label>Company<input name="company_name" value={gapForm.company_name} onChange={(e) => update(gapForm, setGapForm, e)} /></label>
            <label>Job description<textarea name="job_description" value={gapForm.job_description} onChange={(e) => update(gapForm, setGapForm, e)} required /></label>
            <button className="primary" disabled={busy}>{busy ? "Analyzing…" : "Analyze career gaps"}</button>
          </form>
          {gap && (
            <div>
              <h3>Overall compatibility: {gap.overallCompatibility}%</h3>
              <p>Skills {gap.breakdown.skillsCompatibility}% · Experience {gap.breakdown.experienceCompatibility}% · Education {gap.breakdown.educationCompatibility}% · Coverage {gap.breakdown.requirementCoverage}%</p>
              <h3>Matching skills</h3>
              <p>{gap.matchingSkills.join(", ") || "No extracted matches."}</p>
              <h3>Partially matching skills</h3>
              <p>{gap.partiallyMatchingSkills.join(", ") || "No partial matches extracted."}</p>
              <h3>Missing skills</h3>
              {gap.recommendations.map((item) => (
                <div className="platform-job" key={item.skill}>
                  <div><b>{item.skill}</b><span>{item.mandatory ? "Mandatory" : "Preferred"} · {item.whyItMatters}</span><p>{item.learningAction}</p><p>{item.project}</p></div>
                </div>
              ))}
              {!gap.recommendations.length && <p>No missing skills were extracted.</p>}
            </div>
          )}
        </>
      )}

      {tab === "Roadmap" && (
        <>
          <form className="platform-form" onSubmit={createRoadmap}>
            <label>Target role<input name="target_role" value={roadmapForm.target_role} onChange={(e) => update(roadmapForm, setRoadmapForm, e)} required /></label>
            <label>Optional job description<textarea name="job_description" value={roadmapForm.job_description} onChange={(e) => update(roadmapForm, setRoadmapForm, e)} /></label>
            <button className="primary" disabled={busy}>{busy ? "Creating…" : "Create personalized roadmap"}</button>
          </form>
          {roadmaps.map((roadmap) => (
            <div key={roadmap.id}>
              <h3>{roadmap.targetRole}</h3>
              {roadmap.milestones.map((milestone) => (
                <label className="platform-job" key={milestone._id}>
                  <input type="checkbox" checked={milestone.completed} onChange={() => toggleMilestone(roadmap.id, milestone)} />
                  <div><b>{milestone.title}</b><span>{milestone.priority} · {milestone.estimatedEffort}</span><p>{milestone.description}</p><p>{milestone.suggestedProject}</p></div>
                  <textarea
                    aria-label={`Notes for ${milestone.title}`}
                    value={milestone.notes || ""}
                    onChange={(event) =>
                      setRoadmaps((current) =>
                        current.map((item) =>
                          item.id === roadmap.id
                            ? {
                                ...item,
                                milestones: item.milestones.map((entry) =>
                                  entry._id === milestone._id
                                    ? { ...entry, notes: event.target.value }
                                    : entry,
                                ),
                              }
                            : item,
                        ),
                      )
                    }
                    onBlur={(event) =>
                      saveMilestoneNotes(roadmap.id, milestone, event.target.value)
                    }
                  />
                </label>
              ))}
            </div>
          ))}
        </>
      )}

      {tab === "Resume Evolution" && (
        <>
          <form className="platform-form" onSubmit={compareVersions}>
            <label>Version A<select name="version_a_id" value={comparisonForm.version_a_id} onChange={(e) => update(comparisonForm, setComparisonForm, e)} required><option value="">Select</option>{versions.map((v) => <option key={v.id} value={v.id}>{v.fileName}</option>)}</select></label>
            <label>Version B<select name="version_b_id" value={comparisonForm.version_b_id} onChange={(e) => update(comparisonForm, setComparisonForm, e)} required><option value="">Select</option>{versions.map((v) => <option key={v.id} value={v.id}>{v.fileName}</option>)}</select></label>
            <label>Job title<input name="job_title" value={comparisonForm.job_title} onChange={(e) => update(comparisonForm, setComparisonForm, e)} /></label>
            <label>Same job description<textarea name="job_description" value={comparisonForm.job_description} onChange={(e) => update(comparisonForm, setComparisonForm, e)} required /></label>
            <button className="primary" disabled={busy}>{busy ? "Comparing…" : "Compare versions"}</button>
          </form>
          {comparison && (
            <div>
              <h3>Compatibility: {comparison.compatibilityA}% → {comparison.compatibilityB}% ({comparison.compatibilityChange >= 0 ? "+" : ""}{comparison.compatibilityChange} points)</h3>
              <p>Added: {comparison.skillsAdded.join(", ") || "None"}</p>
              <p>Removed: {comparison.skillsRemoved.join(", ") || "None"}</p>
              <p>Experience added: {comparison.experienceAdded.join("; ") || "None"}</p>
              <p>Projects added: {comparison.projectsAdded.join("; ") || "None"}</p>
              <p>Education added: {comparison.educationAdded.join("; ") || "None"}</p>
              <p>Missing after update: {comparison.missingRequirementsB.join(", ") || "None"}</p>
            </div>
          )}
        </>
      )}

      {tab === "Job Intelligence" && (
        <>
          <form className="platform-form" onSubmit={analyzeJob}>
            <label>Job title<input name="job_title" value={jobForm.job_title} onChange={(e) => update(jobForm, setJobForm, e)} /></label>
            <label>Company<input name="company_name" value={jobForm.company_name} onChange={(e) => update(jobForm, setJobForm, e)} /></label>
            <label>Location<input name="location" value={jobForm.location} onChange={(e) => update(jobForm, setJobForm, e)} /></label>
            <label>Original URL<input name="original_url" type="url" value={jobForm.original_url} onChange={(e) => update(jobForm, setJobForm, e)} /></label>
            <label>Job description<textarea name="job_description" value={jobForm.job_description} onChange={(e) => update(jobForm, setJobForm, e)} required /></label>
            <button className="primary" disabled={busy}>{busy ? "Extracting…" : "Extract and save job intelligence"}</button>
          </form>
          {jobInfo && (
            <div>
              <h3>Extracted job</h3>
              <p>{jobInfo.jobTitle || "No title extracted."}{jobInfo.companyName ? ` · ${jobInfo.companyName}` : ""}{jobInfo.location ? ` · ${jobInfo.location}` : ""}{jobInfo.employmentType ? ` · ${jobInfo.employmentType}` : ""}</p>
              <h3>Required skills</h3><p>{jobInfo.requiredSkills.join(", ") || "None extracted."}</p>
              <h3>Preferred skills</h3><p>{jobInfo.preferredSkills.join(", ") || "None extracted."}</p>
              <h3>Experience</h3><p>{jobInfo.experienceYears ? `${jobInfo.experienceYears} years` : "Not explicitly stated."}</p>
              <h3>Education</h3><p>{jobInfo.education.join(", ") || "Not explicitly stated."}</p>
              <h3>Technical requirements</h3><p>{jobInfo.technicalRequirements.join(", ") || "None extracted."}</p>
            </div>
          )}
        </>
      )}

      {tab === "Applications" && analytics && (
        <div>
          <h3>Application analytics</h3>
          <p>Total: {analytics.total}</p>
          <p>Interview rate: {analytics.interviewRate}% · Rejection rate: {analytics.rejectionRate}%</p>
          <p>Status: {Object.entries(analytics.statusCounts).map(([key, value]) => `${key}: ${value}`).join(", ") || "No applications."}</p>
          <p>Sources: {Object.entries(analytics.sourceCounts).map(([key, value]) => `${key}: ${value}`).join(", ") || "No applications."}</p>
          <p>Companies: {Object.entries(analytics.companies).map(([key, value]) => `${key}: ${value}`).join(", ") || "No company data."}</p>
          <p>Roles: {Object.entries(analytics.roles).map(([key, value]) => `${key}: ${value}`).join(", ") || "No role data."}</p>
          <p>Resume versions used: {Object.entries(analytics.resumeVersions).map(([key, value]) => `${key}: ${value}`).join(", ") || "No resume version data."}</p>
          <p>Recorded missing skills: {Object.entries(analytics.missingSkills).map(([key, value]) => `${key}: ${value}`).join(", ") || "No gap data."}</p>
          <p>Compatibility ranges: {Object.entries(analytics.compatibilityRanges).map(([key, value]) => `${key}: ${value}`).join(", ")}</p>
          {analytics.sampleSizeWarning && <p>{analytics.sampleSizeWarning}</p>}
        </div>
      )}

      {tab === "Interview" && (
        <>
          {!interview ? (
            <form className="platform-form" onSubmit={startInterview}>
              <label>Job title<input name="job_title" value={interviewForm.job_title} onChange={(e) => update(interviewForm, setInterviewForm, e)} /></label>
              <label>Job description<textarea name="job_description" value={interviewForm.job_description} onChange={(e) => update(interviewForm, setInterviewForm, e)} required /></label>
              <button className="primary" disabled={busy}>{busy ? "Creating…" : "Start interview preparation"}</button>
            </form>
          ) : (
            <div>
              <h3>{interview.questions[questionIndex]?.category} question</h3>
              <p>{interview.questions[questionIndex]?.question}</p>
              <p>Suggested points: {interview.questions[questionIndex]?.suggestedPoints.join(", ")}</p>
              <form className="platform-form" onSubmit={submitAnswer}>
                <label>Your answer<textarea value={answer} onChange={(e) => setAnswer(e.target.value)} required /></label>
                <button className="primary" disabled={busy}>{busy ? "Submitting…" : "Submit answer"}</button>
              </form>
              {interview.questions[questionIndex]?.feedback && (
                <div><b>Feedback</b><p>{interview.questions[questionIndex].feedback.summary}</p><p>Improvements: {interview.questions[questionIndex].feedback.improvements.join(" ") || "None."}</p></div>
              )}
              <button className="secondary" disabled={questionIndex === 0} onClick={() => setQuestionIndex((i) => i - 1)}>Previous</button>
              <button className="secondary" disabled={questionIndex >= interview.questions.length - 1} onClick={() => setQuestionIndex((i) => i + 1)}>Next</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
