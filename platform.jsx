import React, { useEffect, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { api } from "./api";
import { buildJobPayload, resetJobForm } from "./platform-form";
import { extractResumeFile } from "./resume";
import { CareerIntelligence } from "./intelligence";
import "./platform.css";

function AuthForm({ mode, onSuccess }) {
  const [role, setRole] = useState("job_seeker");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [phase, setPhase] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setPhase("Authenticating your account…");
    setError("");
    const form = new FormData(event.currentTarget);
    const data = Object.fromEntries(form.entries());
    data.role = role;
    try {
      if (mode === "register") {
        const created = await api.register(data);
        onSuccess(created);
      } else {
        const authenticated = await api.login(data);
        setPhase("Preparing your dashboard…");
        onSuccess(authenticated);
      }
    } catch (caught) {
      setError(caught.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="platform-form" onSubmit={submit}>
      {mode === "register" && (
        <>
          <label>Full name<input name="name" required minLength="2" /></label>
          <label>Account type
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="job_seeker">Job seeker</option>
              <option value="recruiter">Recruiter</option>
            </select>
          </label>
          {role === "recruiter" && (
            <>
              <label>Company name<input name="company_name" required /></label>
              <label>Company website<input name="company_website" type="url" /></label>
            </>
          )}
        </>
      )}
      <label>Email<input name="email" type="email" required /></label>
      <label>Password<input name="password" type="password" minLength="8" required /></label>
      {mode === "register" && (
        <label>Confirm password<input name="confirm_password" type="password" required /></label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? (
          <span className="auth-loader">
            <LoaderCircle className="spin" />
            {phase}
          </span>
        ) : mode === "register" ? "Create account" : "Sign in"}
      </button>
    </form>
  );
}

function RecruiterTools() {
  const [form, setForm] = useState(resetJobForm);
  const [jobs, setJobs] = useState([]);
  const [applicants, setApplicants] = useState([]);
  const [profile, setProfile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.allSettled([
      api.recruiterProfile(),
      api.recruiterJobs(),
      api.recruiterApplicants(),
    ]).then(([profileResult, jobsResult, applicantsResult]) => {
      if (profileResult.status === "fulfilled") setProfile(profileResult.value);
      if (jobsResult.status === "fulfilled") setJobs(jobsResult.value.jobs || []);
      if (applicantsResult.status === "fulfilled")
        setApplicants(applicantsResult.value.applications || []);
    });
  }, []);

  function change(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function create(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    const payload = buildJobPayload(form);
    try {
      if (editingId) {
        await api.updateJob(editingId, payload);
        setJobs((current) =>
          current.map((job) =>
            job.id === editingId
              ? {
                  ...job,
                  title: payload.title,
                  location: payload.location,
                  description: payload.description,
                  requiredSkills: payload.required_skills,
                  employmentType: payload.employment_type,
                  experienceLevel: payload.experience_level,
                  salary: payload.salary,
                  applicationUrl: payload.application_url,
                  status: payload.status,
                }
              : job,
          ),
        );
        setMessage("Job updated.");
      } else {
        const created = await api.createJob(payload);
        setJobs((current) => [created, ...current]);
        setMessage("Job published.");
      }
      setForm(resetJobForm());
      setEditingId(null);
    } catch (caught) {
      setError(caught.message || "Could not save this job.");
    } finally {
      setBusy(false);
    }
  }

  function edit(job) {
    setEditingId(job.id);
    setForm({
      title: job.title || "",
      location: job.location || "",
      description: job.description || "",
      required_skills: (job.requiredSkills || []).join(", "),
      employment_type: job.employmentType || "full_time",
      experience_level: job.experienceLevel || "any",
      salary: job.salary || "",
      application_url: job.applicationUrl || "",
      status: job.status || "published",
    });
    setMessage("");
    setError("");
  }

  async function closeJob(jobId) {
    try {
      await api.closeJob(jobId);
      setJobs((current) =>
        current.map((job) =>
          job.id === jobId ? { ...job, status: "closed" } : job,
        ),
      );
      setMessage("Job closed.");
    } catch (caught) {
      setError(caught.message || "Could not close this job.");
    }
  }

  async function deleteJob(jobId) {
    if (!window.confirm("Delete this job?")) return;
    try {
      await api.deleteJob(jobId);
      setJobs((current) => current.filter((job) => job.id !== jobId));
      setMessage("Job deleted.");
    } catch (caught) {
      setError(caught.message || "Could not delete this job.");
    }
  }

  async function reviewApplicant(applicationId, statusValue) {
    try {
      await api.reviewApplication(applicationId, statusValue);
      setApplicants((current) =>
        current.map((item) =>
          item.id === applicationId ? { ...item, status: statusValue } : item,
        ),
      );
      setMessage("Application status updated.");
    } catch (caught) {
      setError(caught.message || "Could not update application status.");
    }
  }

  return (
    <>
      <section className="platform-panel">
        <h2>{editingId ? "Edit job" : "Publish a job"}</h2>
        {profile?.companyName && <p>Company: {profile.companyName}</p>}
        <form className="platform-form" onSubmit={create}>
          <label>Job title<input name="title" value={form.title} onChange={change} required /></label>
          <label>Location<input name="location" value={form.location} onChange={change} required /></label>
          <label>Description<textarea name="description" value={form.description} onChange={change} required /></label>
          <label>Required skills<input name="required_skills" value={form.required_skills} onChange={change} placeholder="React, TypeScript" /></label>
          <label>Employment type
            <select name="employment_type" value={form.employment_type} onChange={change}>
              {["full_time", "part_time", "contract", "internship", "temporary"].map((value) => <option key={value} value={value}>{value.replace("_", " ")}</option>)}
            </select>
          </label>
          <label>Experience level
            <select name="experience_level" value={form.experience_level} onChange={change}>
              {["any", "entry", "mid", "senior", "lead"].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>Salary<input name="salary" value={form.salary} onChange={change} /></label>
          <label>Application URL<input name="application_url" value={form.application_url} onChange={change} type="url" /></label>
          <button className="primary" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Publish job"}</button>
        </form>
        {message && <p className="platform-success" role="status">{message}</p>}
        {error && <p className="platform-error" role="alert">{error}</p>}
      </section>
      <section className="platform-panel">
        <h2>Your jobs</h2>
        {jobs.length === 0 ? <p>No jobs published yet.</p> : jobs.map((job) => (
          <div className="platform-job" key={job.id}>
            <div><b>{job.title}</b><span>{job.location} · {job.status}</span></div>
            <div>
              <button onClick={() => edit(job)}>Edit</button>
              {job.status !== "closed" && <button onClick={() => closeJob(job.id)}>Close</button>}
              <button onClick={() => deleteJob(job.id)}>Delete</button>
            </div>
          </div>
        ))}
      </section>
      <section className="platform-panel">
        <h2>Applicants</h2>
        {applicants.length === 0 ? <p>No applicants yet.</p> : applicants.map((item) => (
          <div className="platform-job" key={item.id || item._id}>
            <div><b>{item.applicant?.name || item.userId}</b><span>{item.status}</span></div>
            <select
              value={item.status}
              onChange={(event) => reviewApplicant(item.id, event.target.value)}
            >
              {["planning", "applied", "under_review", "shortlisted", "interview", "rejected", "accepted", "withdrawn", "offer"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        ))}
      </section>
    </>
  );
}

function emptyProfileForm() {
  return {
    name: "",
    headline: "",
    location: "",
    skills: "",
    education: "[]",
    experience: "[]",
    projects: "[]",
    certifications: "[]",
    career_preferences: "{}",
  };
}

function profileToForm(profile) {
  return {
    name: profile.name || "",
    headline: profile.headline || "",
    location: profile.location || "",
    skills: (profile.skills || []).join(", "),
    education: JSON.stringify(profile.education || [], null, 2),
    experience: JSON.stringify(profile.experience || [], null, 2),
    projects: JSON.stringify(profile.projects || [], null, 2),
    certifications: JSON.stringify(profile.certifications || [], null, 2),
    career_preferences: JSON.stringify(profile.careerPreferences || {}, null, 2),
  };
}

function parseProfileForm(form) {
  function parseJson(value, label) {
    try {
      return JSON.parse(value || "[]");
    } catch {
      throw Error(`${label} must contain valid JSON.`);
    }

  }
  return {
    name: form.name.trim(),
    headline: form.headline.trim() || null,
    location: form.location.trim() || null,
    skills: form.skills.split(",").map((item) => item.trim()).filter(Boolean),
    education: parseJson(form.education, "Education"),
    experience: parseJson(form.experience, "Experience"),
    projects: parseJson(form.projects, "Projects"),
    certifications: parseJson(form.certifications, "Certifications"),
    career_preferences: parseJson(form.career_preferences, "Career preferences"),
  };
}

function detectResumeName(text) {
  const labeled = text.match(
    /(?:full\s+)?name\s*[:\-]\s*([A-Za-z][A-Za-z .'-]{1,80})/i,
  );
  if (labeled) return labeled[1].trim();
  const firstLine = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  if (!firstLine || firstLine.length > 80) return "";
  const words = firstLine.replace(/[^A-Za-z .'-]/g, " ").trim().split(/\s+/);
  return words.length >= 2 && words.length <= 5 ? words.join(" ") : "";
}

function namesMatch(a, b) {
  const normalize = (value) =>
    value.toLowerCase().replace(/[^a-z]/g, "");
  return normalize(a) === normalize(b);
}

export function CareerProfileWorkspace({ onProfileChange }) {
  const [profiles, setProfiles] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState(emptyProfileForm);
  const [versions, setVersions] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadProfileData(profileId) {
    setSelectedId(profileId);
    onProfileChange(profileId);
    if (!profileId) {
      setVersions([]);
      setAnalyses([]);
      return;
    }
    try {
      const [resumeResult, analysisResult] = await Promise.all([
        api.resumeVersions(profileId),
        api.analyses(profileId),
      ]);
      setVersions(resumeResult.versions || []);
      setAnalyses(analysisResult.analyses || []);
    } catch (caught) {
      setError(caught.message || "Could not load profile data.");
    }
  }

  async function loadProfiles() {
    try {
      const result = await api.careerProfiles();
      const items = result.profiles || [];
      setProfiles(items);
      if (items.length) {
        setForm(profileToForm(items[0]));
        await loadProfileData(items[0].id);
      }
    } catch (caught) {
      setError(caught.message || "Could not load career profiles.");
    }
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const payload = parseProfileForm(form);
      if (selectedId) {
        await api.updateCareerProfile(selectedId, payload);
        setProfiles((current) =>
          current.map((profile) =>
            profile.id === selectedId
              ? {
                  ...profile,
                  ...payload,
                  careerPreferences: payload.career_preferences,
                }
              : profile,
          ),
        );
        setMessage("Career profile updated.");
      } else {
        const created = await api.createCareerProfile(payload);
        setProfiles((current) => [created, ...current]);
        setForm(profileToForm(created));
        await loadProfileData(created.id);
        setMessage("Career profile created.");
      }
    } catch (caught) {
      setError(caught.message || "Could not save this profile.");
    } finally {
      setBusy(false);
    }
  }

  async function selectProfile(profileId) {
    const profile = profiles.find((item) => item.id === profileId);
    setForm(profile ? profileToForm(profile) : emptyProfileForm());
    setError("");
    await loadProfileData(profileId);
  }

  async function archiveProfile() {
    if (!selectedId || !window.confirm("Archive this career profile?")) return;
    setBusy(true);
    setError("");
    try {
      await api.archiveCareerProfile(selectedId);
      const remaining = profiles.filter((profile) => profile.id !== selectedId);
      setProfiles(remaining);
      setForm(emptyProfileForm());
      await loadProfileData("");
      setMessage("Career profile archived.");
    } catch (caught) {
      setError(caught.message || "Could not archive this profile.");
    } finally {
      setBusy(false);
    }
  }

  async function uploadResume(event) {
    const file = event.target.files?.[0];
    if (!file || !selectedId) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const text = (await extractResumeFile(file)).trim();
      if (!text) throw Error("No readable resume text was found.");
      const selectedProfile = profiles.find((profile) => profile.id === selectedId);
      const detectedName = detectResumeName(text);
      let targetProfileId = selectedId;
      let activate = true;

      if (detectedName && selectedProfile && !namesMatch(detectedName, selectedProfile.name)) {
        const createNew = window.confirm(
          `This resume appears to belong to ${detectedName}, different from ${selectedProfile.name}. Create another career profile?`,
        );
        if (!createNew) return;
        const createdProfile = await api.createCareerProfile({ name: detectedName });
        setProfiles((current) => [createdProfile, ...current]);
        setForm(profileToForm(createdProfile));
        targetProfileId = createdProfile.id;
        await loadProfileData(targetProfileId);
      } else if (detectedName && selectedProfile) {
        const replace = window.confirm(
          `A resume for ${detectedName} was detected. Update the active resume?`,
        );
        if (!replace) {
          const keep = window.confirm(
            "Keep the current active resume and save this as another version?",
          );
          if (!keep) return;
          activate = false;
        }
      } else if (!window.confirm(
        "The resume name could not be detected. Save this resume to the selected career profile?",
      )) {
        return;
      }

      const created = await api.createResumeVersion(targetProfileId, {
        file_name: file.name,
        extracted_text: text,
        source: "upload",
        activate,
      });
      await loadProfileData(targetProfileId);
      setMessage("Resume version saved.");
    } catch (caught) {
      setError(caught.message || "Could not save this resume.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }

  }

  async function importLegacyData() {
    if (!selectedId || !window.confirm(
      "Import this browser's legacy reports and saved jobs into the selected career profile?",
    )) return;
    if (localStorage.getItem("cmLegacyImportedProfileId") === selectedId) {
      setMessage("Legacy browser data was already imported for this profile.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let reports = [];
      let saved = [];
      try {
        reports = JSON.parse(localStorage.getItem("cmHistory") || "[]");
        saved = JSON.parse(localStorage.getItem("cmSavedJobs") || "[]");
      } catch {
        throw Error("Legacy browser data is invalid.");
      }
      if (!Array.isArray(reports) || !Array.isArray(saved))
        throw Error("Legacy browser data is invalid.");
      await Promise.all([
        ...reports.map((item) =>
          api.createAnalysis(selectedId, {
            job_title: item.title || "Imported report",
            job_description: item.title || "Imported report",
            compatibility_score: Number(item.confidence) || 0,
            detected_skills: [...(item.matched || []), ...(item.missing || [])],
            matched_skills: item.matched || [],
            missing_skills: item.missing || [],
            result: item,
            model_metadata: { legacy: true },
            created_at: Number.isFinite(item.id)
              ? new Date(item.id).toISOString()
              : undefined,
          }),
        ),
        ...saved.map((record) =>
          api.saveJobForProfile(selectedId, {
            job_id: record.job?.id,
            source: "jooble",
            job_snapshot: record.job || {},
          }),
        ),
      ]);
      localStorage.setItem("cmLegacyImportedProfileId", selectedId);
      localStorage.removeItem("cmHistory");
      localStorage.removeItem("cmSavedJobs");
      setMessage(`Imported ${reports.length} report(s) and ${saved.length} saved job(s).`);
      await loadProfileData(selectedId);
    } catch (caught) {
      setError(caught.message || "Could not import legacy browser data.");
    } finally {
      setBusy(false);
    }
  }

  async function activateVersion(versionId) {
    setBusy(true);
    setError("");
    try {
      await api.activateResumeVersion(selectedId, versionId);
      setVersions((current) =>
        current.map((version) => ({
          ...version,
          isActive: version.id === versionId,
        })),
      );
      setMessage("Active resume updated.");
    } catch (caught) {
      setError(caught.message || "Could not activate this resume.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteVersion(versionId) {
    if (!window.confirm("Delete this resume version?")) return;
    setBusy(true);
    setError("");
    try {
      await api.deleteResumeVersion(selectedId, versionId);
      setVersions((current) => current.filter((version) => version.id !== versionId));
      setMessage("Resume version deleted.");
    } catch (caught) {
      setError(caught.message || "Could not delete this resume.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="platform-panel">
      <h2>Career profiles</h2>
      <div className="platform-form">
        <label>
          Active profile
          <select value={selectedId} onChange={(event) => selectProfile(event.target.value)}>
            <option value="">Create a new profile</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>{profile.name}</option>
            ))}
          </select>
        </label>
      </div>
      <form className="platform-form" onSubmit={saveProfile}>
        <label>Full name<input name="name" value={form.name} onChange={change} required /></label>
        <label>Professional headline<input name="headline" value={form.headline} onChange={change} /></label>
        <label>Location<input name="location" value={form.location} onChange={change} /></label>
        <label>Skills (comma separated)<input name="skills" value={form.skills} onChange={change} /></label>
        <label>Education JSON<textarea name="education" value={form.education} onChange={change} /></label>
        <label>Experience JSON<textarea name="experience" value={form.experience} onChange={change} /></label>
        <label>Projects JSON<textarea name="projects" value={form.projects} onChange={change} /></label>
        <label>Certifications JSON<textarea name="certifications" value={form.certifications} onChange={change} /></label>
        <label>Career preferences JSON<textarea name="career_preferences" value={form.career_preferences} onChange={change} /></label>
        <button className="primary" disabled={busy}>{busy ? "Saving…" : selectedId ? "Save profile" : "Create profile"}</button>
      </form>
      {selectedId && (
        <>
          <div className="platform-form">
            <label>Upload resume PDF or TXT<input type="file" accept=".pdf,.txt" onChange={uploadResume} disabled={busy} /></label>
          </div>
          <button className="secondary" onClick={importLegacyData} disabled={busy}>
            Import legacy browser data
          </button>
          <h3>Resume versions</h3>
          {versions.length === 0 ? <p>No resume versions yet.</p> : versions.map((version) => (
            <div className="platform-job" key={version.id}>
              <div><b>{version.fileName}</b><span>{version.isActive ? "Active" : "Saved"} · {new Date(version.createdAt).toLocaleDateString()}</span></div>
              <div>
                {!version.isActive && <button onClick={() => activateVersion(version.id)}>Activate</button>}
                {!version.isActive && <button onClick={() => deleteVersion(version.id)}>Delete</button>}
              </div>
            </div>
          ))}
          <h3>Analysis history</h3>
          {analyses.length === 0 ? <p>No analyses saved yet.</p> : analyses.map((analysis) => (
            <div className="platform-job" key={analysis.id}>
              <div><b>{analysis.jobTitle}</b><span>{analysis.companyName || "No company"} · {analysis.compatibilityScore}% · {new Date(analysis.createdAt).toLocaleDateString()}</span></div>
            </div>
          ))}
          <button className="secondary" onClick={archiveProfile} disabled={busy}>Archive profile</button>
        </>
      )}
      {message && <p className="platform-success" role="status">{message}</p>}
      {error && <p className="platform-error" role="alert">{error}</p>}
    </section>
  );
}

export function JobSeekerTools({ onProfileChange }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [profileId, setProfileId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      api.recruiterPublishedJobs(),
      api.seekerApplications(),
    ]).then(([jobResult, applicationResult]) => {
      setJobs(jobResult.jobs || []);
      setApplications(applicationResult.applications || []);
    }).catch((caught) => {
      setError(caught.message || "Could not load recruiter jobs.");
    });
  }, []);

  async function apply(event) {
    event.preventDefault();
    if (!selectedJobId || busy) return;
    if (!profileId) {
      setError("Select a career profile before applying.");
      return;
    }

    const selected = jobs.find((job) => job.id === selectedJobId);
    if (!selected) {
      setError("Choose a recruiter-posted job.");
      return;
    }
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await api.applyForJob(selected.id, selected.recruiterId || "", coverLetter, profileId);
      setMessage("Application submitted.");
      setCoverLetter("");
      setSelectedJobId("");
      const result = await api.seekerApplications();
      setApplications(result.applications || []);
    } catch (caught) {
      setError(caught.message || "Could not submit the application.");
    } finally {
      setBusy(false);
    }
  }

  async function updateApplicationStatus(applicationId, status) {
    try {
      await api.updateApplication(applicationId, status);
      setApplications((current) =>
        current.map((item) =>
          item.id === applicationId ? { ...item, status } : item,
        ),
      );
      setMessage("Application status updated.");
    } catch (caught) {
      setError(caught.message || "Could not update application status.");
    }
  }

  return (
    <>
      <CareerProfileWorkspace
        onProfileChange={(id) => {
          setProfileId(id);
          onProfileChange?.(id);
        }}
      />
      <CareerIntelligence profileId={profileId} />
      <section className="platform-panel">
        <h2>Recruiter-posted jobs</h2>
        {jobs.length === 0 ? <p>No recruiter jobs are available yet.</p> : (
          <div className="platform-job-list">
            {jobs.map((job) => (
              <div className="platform-job" key={job.id}>
                <div>
                  <b>{job.title}</b>
                  <span>{job.company || "Recruiter"} · {job.location} · {job.employmentType || "full_time"}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="platform-panel">
        <h2>Apply for a job</h2>
        {jobs.length === 0 ? (
          <p>Recruiter jobs must be published before you can apply.</p>
        ) : (
          <form className="platform-form" onSubmit={apply}>
            <label>
              Job
              <select
                value={selectedJobId}
                onChange={(event) => setSelectedJobId(event.target.value)}
                required
              >
                <option value="">Select a recruiter-posted job</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} — {job.company || job.location}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Cover letter
              <textarea
                value={coverLetter}
                onChange={(event) => setCoverLetter(event.target.value)}
                placeholder="Introduce yourself and explain why you are a good fit."
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? "Submitting…" : "Submit application"}
            </button>
          </form>
        )}
        {message && <p className="platform-success" role="status">{message}</p>}
        {error && <p className="platform-error" role="alert">{error}</p>}
      </section>
      <section className="platform-panel">
        <h2>Your applications</h2>
        {applications.length === 0 ? <p>You have not applied to any jobs yet.</p> : (
          <div className="platform-job-list">
            {applications.map((item) => (
              <div className="platform-job" key={item.id}>
                <div>
                  <b>{item.job?.title || "Recruiter job"}</b>
                  <span>{item.job?.company || item.job?.location || "Recruiter"} · {item.status}</span>
                </div>
                <select
                  value={item.status}
                  onChange={(event) => updateApplicationStatus(item.id, event.target.value)}
                >
                  {["saved", "planning", "applied", "under_review", "shortlisted", "interview", "rejected", "accepted", "withdrawn", "offer"].map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function RoleDashboard({ user, onLogout, onProfileChange }) {
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");
  async function setUserStatus(userId, accountStatus) {
    try {
      await api.adminSetUserStatus(userId, accountStatus);
      setUsers((current) =>
        current.map((item) =>
          item.id === userId ? { ...item, accountStatus } : item,
        ),
      );
    } catch (caught) {
      setError(caught.message || "Could not update account status.");
    }
  }
  async function moderateJob(jobId, status) {
    try {
      await api.adminModerateJob(jobId, status);
      setJobs((current) =>
        current.map((item) =>
          item.id === jobId ? { ...item, status } : item,
        ),
      );
    } catch (caught) {
      setError(caught.message || "Could not moderate this job.");
    }
  }
  useEffect(() => {
    if (user.role !== "admin") return;
    api.adminDashboard()
      .then(setData)
      .catch((caught) =>
        setError(caught.message || "Could not load platform metrics."),
      );
    api.adminUsers()
      .then((result) => setUsers(result.users || []))
      .catch((caught) =>
        setError(caught.message || "Could not load platform users."),
      );
    api.adminJobs()
      .then((result) => setJobs(result.jobs || []))
      .catch((caught) =>
        setError(caught.message || "Could not load platform jobs."),
      );
    api.adminApplications()
      .then((result) => setApplications(result.applications || []))
      .catch((caught) =>
        setError(caught.message || "Could not load platform applications."),
      );
  }, [user.role]);
  return (
    <div className="platform-dashboard">
      <div className="platform-heading">
        <div><span>Signed in as {user.role.replace("_", " ")}</span><h1>{user.name}</h1></div>
        <button className="secondary" onClick={onLogout}>Sign out</button>
      </div>
      {user.role === "job_seeker" && (
        <JobSeekerTools onProfileChange={onProfileChange} />
      )}
      {user.role === "recruiter" && <RecruiterTools />}
      {user.role === "admin" && (
        <>
          <section className="platform-panel"><h2>Platform dashboard</h2>
            {error && <p className="platform-error" role="alert">{error}</p>}
            {data ? <div className="platform-stats">{Object.entries(data).map(([key, value]) => <div key={key}><b>{value}</b><span>{key.replace(/([A-Z])/g, " $1").trim()}</span></div>)}</div> : !error && <p>Loading platform metrics…</p>}
          </section>
          <section className="platform-panel">
            <h2>Users and recruiters</h2>
            {users.length === 0 ? <p>No registered users found.</p> : (
              <div className="platform-table">
                {users.map((item) => (
                  <div className="platform-row" key={item.id}>
                    <div><b>{item.name}</b><span>{item.email}</span></div>
                    <span>{item.role.replace("_", " ")}</span>
                    <span>{item.recruiterProfile?.companyName || item.accountStatus || "active"}</span>
                    <select
                      value={item.accountStatus || "active"}
                      onChange={(event) => setUserStatus(item.id, event.target.value)}
                    >
                      <option value="active">active</option>
                      <option value="suspended">suspended</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="platform-panel">
            <h2>Recruiter jobs</h2>
            {jobs.length === 0 ? <p>No jobs published yet.</p> : (
              <div className="platform-table">
                {jobs.map((item) => (
                  <div className="platform-row" key={item.id}>
                    <div><b>{item.title}</b><span>{item.company || item.location}</span></div>
                    <span>{item.source}</span>
                    <span>{item.status}</span>
                    <select
                      value={item.status}
                      onChange={(event) => moderateJob(item.id, event.target.value)}
                    >
                      {["published", "paused", "closed", "rejected"].map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="platform-panel">
            <h2>Applications</h2>
            {applications.length === 0 ? <p>No applications submitted yet.</p> : (
              <div className="platform-table">
                {applications.map((item) => (
                  <div className="platform-row" key={item.id}>
                    <div><b>{item.applicant?.name || item.userId}</b><span>{item.job?.title || item.jobId}</span></div>
                    <span>{item.status}</span>
                    <span>{item.recruiter?.name || "No recruiter"}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export function Account({
  onUser,
  onAuthenticated,
  onProfileChange,
  initialMode = "login",
  onLogout,
  skipSessionCheck = false,
  initialUser = null,
  sessionError = "",
  onRetrySession,
}) {
  const [mode, setMode] = useState(initialMode);
  const [user, setUser] = useState(initialUser);
  const [loading, setLoading] = useState(!skipSessionCheck && !initialUser);
  const refresh = async () => {
    try {
      const payload = await api.me();
      setUser(payload.user);
      onUser?.(payload.user);
    } catch {
      setUser(null);
      onUser?.(null);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    if (skipSessionCheck) {
      setLoading(false);
      setUser(initialUser);
      return;
    }
    refresh();
  }, [skipSessionCheck, initialUser]);
  async function logout() {
    await api.logout();
    setUser(null);
    onUser?.(null);
    onLogout?.();
  }
  if (loading) return <div className="platform-page"><p>Checking session…</p></div>;
  if (user) return <div className="platform-page"><RoleDashboard user={user} onLogout={logout} onProfileChange={onProfileChange} /></div>;
  return (
    <div className="platform-page">
      <section className="platform-auth">
        <div><span className="brand-kicker">Secure account</span><h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1><p>Job seekers and recruiters use separate dashboards with server-enforced permissions.</p></div>
        <div className="platform-auth-box">
          <div className="platform-tabs"><button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Sign in</button><button className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Register</button></div>
          {sessionError && (
            <p className="platform-error" role="alert">
              {sessionError}
              {onRetrySession && (
                <button className="secondary" onClick={onRetrySession}>
                  Retry session check
                </button>
              )}
            </p>
          )}
          <AuthForm
            mode={mode}
            onSuccess={(authenticatedUser) => {
              setUser(authenticatedUser);
              onUser?.(authenticatedUser);
              onAuthenticated?.(authenticatedUser);
            }}
          />
        </div>
      </section>
    </div>
  );
}
