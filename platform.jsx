import "./platform.css";
import React, { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  LoaderCircle,
  ShieldCheck,
  Target,
} from "lucide-react";
import { api } from "./api";
import { buildJobPayload, resetJobForm } from "./platform-form";
import { analysisScoreLabel } from "./analysis-score";
import { extractResumeFile } from "./resume";
import { saveResumeWithConsent } from "./resume-storage";
import { CareerIntelligence } from "./intelligence";
// import "./platform.css"; // replaced by the internal styles below

/* ------------------------------------------------------------------ */
/*  Internal CSS (injected once; no external stylesheet needed)        */
/* ------------------------------------------------------------------ */

const PLATFORM_CSS = `
.platform-page,
.platform-panel,
.platform-dashboard {
  --pf-accent: var(--brand, #1f6b52);
  --pf-accent-ink: var(--brand-dark, #0f3026);
  --pf-accent-soft: #e7f2ed;
  --pf-bg: #f5f7f5;
  --pf-surface: #ffffff;
  --pf-ink: #17221d;
  --pf-ink-2: #56635d;
  --pf-ink-3: #6d7872;
  --pf-line: #dbe2de;
  --pf-line-soft: #edf1ee;
  --pf-ok: #067647;
  --pf-ok-soft: #e7f6ee;
  --pf-warn: #93370d;
  --pf-warn-soft: #fef3e2;
  --pf-bad: #b42318;
  --pf-bad-soft: #fdecea;
  --pf-info: #175cd3;
  --pf-info-soft: #e8f1ff;
  --pf-radius: 12px;
  --pf-radius-sm: 8px;
  --pf-ring: 0 0 0 3px rgb(31 107 82 / 0.18);
  font-family: inherit;
  color: var(--pf-ink);
}
.platform-page *,
.platform-panel *,
.platform-dashboard * {
  box-sizing: border-box;
}

/* ---------- Page shell ---------- */
.platform-page {
  min-height: 100vh;
  padding: clamp(24px, 5vw, 56px) 24px 64px;
  background: var(--pf-bg);
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.platform-dashboard {
  display: grid;
  gap: 20px;
  max-width: 1080px;
  margin: 0 auto;
}
.platform-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 4px;
}
.platform-heading span {
  color: var(--pf-accent);
  font-size: 0.85rem;
  font-weight: 600;
  text-transform: capitalize;
}
.platform-heading h1 {
  margin: 4px 0 0;
  font-size: clamp(1.6rem, 3vw, 2.1rem);
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.15;
}

/* ---------- Panels ---------- */
.platform-panel {
  display: grid;
  gap: 16px;
  padding: 24px;
  border: 1px solid var(--pf-line);
  border-radius: 14px;
  background: var(--pf-surface);
}
.platform-panel > h2,
.platform-panel > h3 {
  margin: 0;
}
.platform-panel h2 {
  font-size: 1.15rem;
  font-weight: 650;
  letter-spacing: -0.02em;
}
.platform-panel h3 {
  margin-top: 8px;
  padding-top: 18px;
  border-top: 1px solid var(--pf-line-soft);
  font-size: 0.98rem;
  font-weight: 650;
}
.platform-panel p {
  margin: 0;
  color: var(--pf-ink-2);
}

/* ---------- Buttons ---------- */
:is(.platform-page, .platform-panel, .platform-dashboard) button {
  font: inherit;
  cursor: pointer;
}
:is(.platform-page, .platform-panel, .platform-dashboard) button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
:is(.platform-page, .platform-panel, .platform-dashboard) button:focus-visible,
:is(.platform-page, .platform-panel, .platform-dashboard) input:focus-visible,
:is(.platform-page, .platform-panel, .platform-dashboard) select:focus-visible,
:is(.platform-page, .platform-panel, .platform-dashboard) textarea:focus-visible {
  outline: none;
  box-shadow: var(--pf-ring);
}
:is(.platform-page, .platform-panel, .platform-dashboard) .primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 18px;
  border: 0;
  border-radius: var(--pf-radius-sm);
  background: var(--pf-accent);
  color: #fff;
  font-weight: 600;
  transition: background 0.15s ease, transform 0.1s ease;
}
:is(.platform-page, .platform-panel, .platform-dashboard) .primary:hover:not(:disabled) {
  background: var(--pf-accent-ink);
}
:is(.platform-page, .platform-panel, .platform-dashboard) .primary:active:not(:disabled) {
  transform: translateY(1px);
}
:is(.platform-page, .platform-panel, .platform-dashboard) .secondary {
  justify-self: start;
  padding: 9px 16px;
  border: 1px solid var(--pf-line);
  border-radius: var(--pf-radius-sm);
  background: var(--pf-surface);
  color: var(--pf-ink-2);
  font-weight: 500;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}
:is(.platform-page, .platform-panel, .platform-dashboard) .secondary:hover:not(:disabled) {
  border-color: #cfd4dc;
  background: var(--pf-bg);
  color: var(--pf-ink);
}
:is(.platform-page, .platform-panel, .platform-dashboard) .secondary.danger,
.platform-job button.danger {
  color: var(--pf-bad);
}
:is(.platform-page, .platform-panel, .platform-dashboard) .secondary.danger:hover:not(:disabled),
.platform-job button.danger:hover {
  border-color: #f3b8b1;
  background: var(--pf-bad-soft);
  color: var(--pf-bad);
}

/* ---------- Forms ---------- */
.platform-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 16px;
}
.platform-form label {
  display: grid;
  align-content: start;
  gap: 6px;
  color: var(--pf-ink);
  font-size: 0.875rem;
  font-weight: 600;
}
.platform-form label:has(textarea),
.platform-form > button,
.platform-form > p {
  grid-column: 1 / -1;
}
.platform-form > button {
  justify-self: start;
}
.platform-form input,
.platform-form select,
.platform-form textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d5d9e0;
  border-radius: var(--pf-radius-sm);
  background: var(--pf-surface);
  color: var(--pf-ink);
  font: inherit;
  font-weight: 400;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}
.platform-form input:hover,
.platform-form select:hover,
.platform-form textarea:hover {
  border-color: #b9c0cb;
}
.platform-form input:focus,
.platform-form select:focus,
.platform-form textarea:focus {
  border-color: var(--pf-accent);
}
.platform-form textarea {
  min-height: 112px;
  resize: vertical;
  font-family: inherit;
}
.platform-form input::placeholder,
.platform-form textarea::placeholder {
  color: var(--pf-ink-3);
}
.platform-form input[type="file"] {
  padding: 8px;
  border-style: dashed;
  background: var(--pf-bg);
  color: var(--pf-ink-2);
  cursor: pointer;
}
.platform-form input[type="file"]::file-selector-button {
  margin-right: 12px;
  padding: 7px 14px;
  border: 1px solid var(--pf-line);
  border-radius: var(--pf-radius-sm);
  background: var(--pf-surface);
  color: var(--pf-ink);
  font: inherit;
  font-weight: 500;
  cursor: pointer;
}

/* ---------- Messages ---------- */
.platform-success,
.platform-error,
.platform-panel p.platform-success,
.platform-panel p.platform-error,
.platform-form > p[role="alert"] {
  padding: 11px 14px;
  border-radius: var(--pf-radius-sm);
  font-size: 0.9rem;
  font-weight: 500;
}
.platform-success,
.platform-panel p.platform-success {
  background: var(--pf-ok-soft);
  color: var(--pf-ok);
}
.platform-error,
.platform-panel p.platform-error,
.platform-form > p[role="alert"] {
  border-left: 3px solid var(--pf-bad);
  background: #fffafa;
  color: #7a271a;
}
.platform-error .secondary {
  margin-left: 12px;
}

/* ---------- Badges ---------- */
.platform-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  padding: 3px 10px 3px 8px;
  border-radius: 99px;
  background: var(--pf-line-soft);
  color: var(--pf-ink-2);
  font-size: 0.78rem;
  font-weight: 600;
  line-height: 1.4;
  text-transform: capitalize;
  white-space: nowrap;
}
.platform-badge::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.85;
}
.platform-badge.published,
.platform-badge.active,
.platform-badge.accepted,
.platform-badge.offer {
  background: var(--pf-ok-soft);
  color: var(--pf-ok);
}
.platform-badge.closed,
.platform-badge.rejected,
.platform-badge.suspended,
.platform-badge.withdrawn {
  background: var(--pf-bad-soft);
  color: var(--pf-bad);
}
.platform-badge.paused,
.platform-badge.planning,
.platform-badge.under_review,
.platform-badge.draft {
  background: var(--pf-warn-soft);
  color: var(--pf-warn);
}
.platform-badge.applied,
.platform-badge.shortlisted,
.platform-badge.interview {
  background: var(--pf-info-soft);
  color: var(--pf-info);
}

/* ---------- Rows & tables ---------- */
.platform-job-list {
  display: grid;
}
.platform-job {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid var(--pf-line-soft);
}
.platform-job:last-child {
  border-bottom: 0;
  padding-bottom: 0;
}
.platform-job > div:first-child {
  display: grid;
  flex: 1;
  min-width: 0;
  gap: 2px;
}
.platform-job b {
  font-weight: 600;
  overflow-wrap: anywhere;
}
.platform-job span {
  color: var(--pf-ink-2);
  font-size: 0.86rem;
}
.platform-job > div:last-child:not(:first-child) {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.platform-job button,
.platform-job select,
.platform-row select {
  padding: 6px 12px;
  border: 1px solid var(--pf-line);
  border-radius: var(--pf-radius-sm);
  background: var(--pf-surface);
  color: var(--pf-ink-2);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 500;
  transition: border-color 0.15s ease, background 0.15s ease, color 0.15s ease;
}
.platform-job select,
.platform-row select {
  padding: 7px 10px;
  color: var(--pf-ink);
  text-transform: capitalize;
}
.platform-job button:hover {
  border-color: #cfd4dc;
  background: var(--pf-bg);
  color: var(--pf-ink);
}
.platform-table {
  overflow-x: auto;
  border: 1px solid var(--pf-line);
  border-radius: var(--pf-radius);
}
.platform-row {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 12px 18px;
  border-bottom: 1px solid var(--pf-line-soft);
  transition: background 0.12s ease;
}
.platform-row:last-child {
  border-bottom: 0;
}
.platform-row:hover {
  background: #fafbfc;
}
.platform-row > :first-child {
  display: grid;
  flex: 2 1 200px;
  min-width: 0;
  gap: 2px;
}
.platform-row > :not(:first-child) {
  flex: 1 1 110px;
}
.platform-row > select {
  flex: 0 1 140px;
}
.platform-row b {
  font-weight: 600;
}
.platform-row span {
  color: var(--pf-ink-2);
  font-size: 0.86rem;
  overflow-wrap: anywhere;
  text-transform: capitalize;
}
.platform-row > :first-child span {
  text-transform: none;
}

/* ---------- Stats ---------- */
.platform-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  overflow: hidden;
  border: 1px solid var(--pf-line);
  border-radius: var(--pf-radius);
}
.platform-stats > div {
  display: grid;
  gap: 4px;
  padding: 16px 18px;
  margin: 0 -1px -1px 0;
  border-right: 1px solid var(--pf-line);
  border-bottom: 1px solid var(--pf-line);
}
.platform-stats b {
  font-size: 1.6rem;
  font-weight: 650;
  letter-spacing: -0.03em;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
}
.platform-stats span {
  color: var(--pf-ink-2);
  font-size: 0.82rem;
  text-transform: capitalize;
}

/* ---------- Auth ---------- */
.platform-auth {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 440px);
  gap: clamp(32px, 6vw, 80px);
  align-items: center;
  max-width: 1040px;
  min-height: calc(100vh - 280px);
  margin: 0 auto;
}
.platform-auth .brand-kicker {
  display: inline-flex;
  align-items: center;
  padding: 0;
  color: var(--pf-accent);
  font-size: 0.82rem;
  font-weight: 500;
}
.platform-auth h1 {
  margin: 18px 0 12px;
  font-size: clamp(2rem, 4.4vw, 3.1rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.05;
}
.platform-auth > div:first-child > p {
  max-width: 44ch;
  margin: 0;
  color: var(--pf-ink-2);
  font-size: 1.05rem;
}
.platform-benefits {
  display: grid;
  gap: 14px;
  margin: 28px 0 0;
  padding: 0;
  list-style: none;
}
.platform-benefits li {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--pf-ink-2);
  font-size: 0.95rem;
}
.platform-benefits svg {
  flex: none;
  width: 34px;
  height: 34px;
  padding: 8px;
  border-radius: 10px;
  background: var(--pf-accent-soft);
  color: var(--pf-accent);
  stroke-width: 1.75;
}
.platform-auth-box {
  display: grid;
  gap: 20px;
  padding: 28px;
  border: 1px solid var(--pf-line);
  border-radius: 16px;
  background: var(--pf-surface);
  box-shadow: 0 8px 24px rgb(23 34 29 / 0.07);
}
.platform-auth-box .platform-form {
  grid-template-columns: 1fr;
}
.platform-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: var(--pf-line-soft);
}
.platform-tabs button {
  padding: 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--pf-ink-2);
  font-weight: 500;
  transition: background 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
}
.platform-tabs button.active {
  background: var(--pf-surface);
  color: var(--pf-ink);
  font-weight: 600;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.12);
}
.platform-auth-box .primary {
  width: 100%;
  margin-top: 4px;
}
.auth-loader {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.platform-page .spin,
.platform-auth-box .spin {
  width: 18px;
  height: 18px;
  animation: pf-spin 0.8s linear infinite;
}
@keyframes pf-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 860px) {
  .platform-auth {
    grid-template-columns: 1fr;
    min-height: 0;
  }
  .platform-heading {
    flex-direction: column;
    align-items: flex-start;
  }
}
@media (max-width: 560px) {
  .platform-page {
    padding: 20px 14px 48px;
  }
  .platform-panel {
    padding: 18px 16px;
  }
  .platform-job,
  .platform-row {
    flex-wrap: wrap;
  }
  .platform-auth-box {
    padding: 20px 16px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .platform-page *,
  .platform-panel * {
    animation: none !important;
    transition: none !important;
  }
}
`;

if (typeof document !== "undefined") {
  const STYLE_ID = "platform-internal-css";
  let tag = document.getElementById(STYLE_ID);
  if (!tag) {
    tag = document.createElement("style");
    tag.id = STYLE_ID;
    document.head.appendChild(tag);
  }
  tag.textContent = PLATFORM_CSS;
}

/* ------------------------------------------------------------------ */
/*  Small presentational helper                                        */
/* ------------------------------------------------------------------ */

function Badge({ status }) {
  const value = String(status || "");
  return (
    <span className={`platform-badge ${value.toLowerCase()}`}>
      {value.replace(/_/g, " ")}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Components (logic unchanged)                                       */
/* ------------------------------------------------------------------ */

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
          <label>
            Full name
            <input name="name" required minLength="2" autoComplete="name" />
          </label>
          <label>
            Account type
            <select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="job_seeker">Job seeker</option>
              <option value="recruiter">Recruiter</option>
            </select>
          </label>
          {role === "recruiter" && (
            <>
              <label>
                Company name
                <input name="company_name" required />
              </label>
              <label>
                Company website
                <input
                  name="company_website"
                  type="url"
                  placeholder="https://"
                />
              </label>
            </>
          )}
        </>
      )}
      <label>
        Email
        <input name="email" type="email" required autoComplete="email" />
      </label>
      <label>
        Password
        <input
          name="password"
          type="password"
          minLength="8"
          required
          autoComplete={
            mode === "register" ? "new-password" : "current-password"
          }
        />
      </label>
      {mode === "register" && (
        <label>
          Confirm password
          <input
            name="confirm_password"
            type="password"
            required
            autoComplete="new-password"
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        {busy ? (
          <span className="auth-loader">
            <LoaderCircle className="spin" />
            {phase}
          </span>
        ) : mode === "register" ? (
          "Create account"
        ) : (
          "Sign in"
        )}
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
      if (jobsResult.status === "fulfilled")
        setJobs(jobsResult.value.jobs || []);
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
          <label>
            Job title
            <input name="title" value={form.title} onChange={change} required />
          </label>
          <label>
            Location
            <input
              name="location"
              value={form.location}
              onChange={change}
              required
            />
          </label>
          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              required
            />
          </label>
          <label>
            Required skills
            <input
              name="required_skills"
              value={form.required_skills}
              onChange={change}
              placeholder="React, TypeScript"
            />
          </label>
          <label>
            Employment type
            <select
              name="employment_type"
              value={form.employment_type}
              onChange={change}
            >
              {[
                "full_time",
                "part_time",
                "contract",
                "internship",
                "temporary",
              ].map((value) => (
                <option key={value} value={value}>
                  {value.replace("_", " ")}
                </option>
              ))}
            </select>
          </label>
          <label>
            Experience level
            <select
              name="experience_level"
              value={form.experience_level}
              onChange={change}
            >
              {["any", "entry", "mid", "senior", "lead"].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Salary
            <input name="salary" value={form.salary} onChange={change} />
          </label>
          <label>
            Application URL
            <input
              name="application_url"
              value={form.application_url}
              onChange={change}
              type="url"
            />
          </label>
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : editingId ? "Save changes" : "Publish job"}
          </button>
        </form>
        {message && (
          <p className="platform-success" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="platform-error" role="alert">
            {error}
          </p>
        )}
      </section>
      <section className="platform-panel">
        <h2>Your jobs</h2>
        {jobs.length === 0 ? (
          <p>No jobs published yet.</p>
        ) : (
          <div className="platform-job-list">
            {jobs.map((job) => (
              <div className="platform-job" key={job.id}>
                <div>
                  <b>{job.title}</b>
                  <span>{job.location}</span>
                </div>
                <Badge status={job.status} />
                <div>
                  <button onClick={() => edit(job)}>Edit</button>
                  {job.status !== "closed" && (
                    <button onClick={() => closeJob(job.id)}>Close</button>
                  )}
                  <button className="danger" onClick={() => deleteJob(job.id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="platform-panel">
        <h2>Applicants</h2>
        {applicants.length === 0 ? (
          <p>No applicants yet.</p>
        ) : (
          <div className="platform-job-list">
            {applicants.map((item) => (
              <div className="platform-job" key={item.id || item._id}>
                <div>
                  <b>{item.applicant?.name || item.userId}</b>
                </div>
                <Badge status={item.status} />
                <select
                  value={item.status}
                  onChange={(event) =>
                    reviewApplicant(item.id, event.target.value)
                  }
                >
                  {[
                    "planning",
                    "applied",
                    "under_review",
                    "shortlisted",
                    "interview",
                    "rejected",
                    "accepted",
                    "withdrawn",
                    "offer",
                  ].map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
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
    career_preferences: JSON.stringify(
      profile.careerPreferences || {},
      null,
      2,
    ),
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
    skills: form.skills
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean),
    education: parseJson(form.education, "Education"),
    experience: parseJson(form.experience, "Experience"),
    projects: parseJson(form.projects, "Projects"),
    certifications: parseJson(form.certifications, "Certifications"),
    career_preferences: parseJson(
      form.career_preferences,
      "Career preferences",
    ),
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
  const words = firstLine
    .replace(/[^A-Za-z .'-]/g, " ")
    .trim()
    .split(/\s+/);
  return words.length >= 2 && words.length <= 5 ? words.join(" ") : "";
}

function namesMatch(a, b) {
  const normalize = (value) => value.toLowerCase().replace(/[^a-z]/g, "");
  return normalize(a) === normalize(b);
}

export function CareerProfileWorkspace({
  onProfileChange,
  selectedProfileId = "",
}) {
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
      const selected =
        items.find((profile) => profile.id === selectedProfileId) || items[0];
      if (selected) {
        setForm(profileToForm(selected));
        await loadProfileData(selected.id);
      }
    } catch (caught) {
      setError(caught.message || "Could not load career profiles.");
    }
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  useEffect(() => {
    if (
      selectedProfileId &&
      selectedProfileId !== selectedId &&
      profiles.some((profile) => profile.id === selectedProfileId)
    ) {
      selectProfile(selectedProfileId);
    }
  }, [selectedProfileId, selectedId, profiles]);

  function change(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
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
      const selectedProfile = profiles.find(
        (profile) => profile.id === selectedId,
      );
      const detectedName = detectResumeName(text);
      let targetProfileId = selectedId;
      let createProfileName = "";
      let activate = true;

      if (
        detectedName &&
        selectedProfile &&
        !namesMatch(detectedName, selectedProfile.name)
      ) {
        const createNew = window.confirm(
          `This resume appears to belong to ${detectedName}, different from ${selectedProfile.name}. Create another career profile?`,
        );
        if (!createNew) return;
        createProfileName = detectedName;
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
      } else if (
        !window.confirm(
          "The resume name could not be detected. Add it to the selected career profile?",
        )
      ) {
        return;
      }

      const saved = await saveResumeWithConsent(
        (disclosure) => window.confirm(disclosure),
        async () => {
          if (createProfileName) {
            const createdProfile = await api.createCareerProfile({
              name: createProfileName,
            });
            setProfiles((current) => [createdProfile, ...current]);
            setForm(profileToForm(createdProfile));
            targetProfileId = createdProfile.id;
            await loadProfileData(targetProfileId);
          }
          await api.createResumeVersion(targetProfileId, {
            file_name: file.name,
            extracted_text: text,
            source: "upload",
            activate,
          });
          await loadProfileData(targetProfileId);
        },
      );
      if (!saved) {
        setMessage(
          "Resume was not sent or saved. You can still analyze it in the local Analyzer.",
        );
        return;
      }
      setMessage("Resume version saved.");
    } catch (caught) {
      setError(caught.message || "Could not save this resume.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function importLegacyData() {
    if (
      !selectedId ||
      !window.confirm(
        "Import this browser's legacy reports and saved jobs into the selected career profile?",
      )
    )
      return;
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
            model_confidence: Number.isFinite(item.confidence)
              ? item.confidence
              : null,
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
      setMessage(
        `Imported ${reports.length} report(s) and ${saved.length} saved job(s).`,
      );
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
      setVersions((current) =>
        current.filter((version) => version.id !== versionId),
      );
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
          <select
            value={selectedId}
            onChange={(event) => selectProfile(event.target.value)}
          >
            <option value="">Create a new profile</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <form className="platform-form" onSubmit={saveProfile}>
        <label>
          Full name
          <input name="name" value={form.name} onChange={change} required />
        </label>
        <label>
          Professional headline
          <input name="headline" value={form.headline} onChange={change} />
        </label>
        <label>
          Location
          <input name="location" value={form.location} onChange={change} />
        </label>
        <label>
          Skills (comma separated)
          <input name="skills" value={form.skills} onChange={change} />
        </label>
        <label>
          Education JSON
          <textarea name="education" value={form.education} onChange={change} />
        </label>
        <label>
          Experience JSON
          <textarea
            name="experience"
            value={form.experience}
            onChange={change}
          />
        </label>
        <label>
          Projects JSON
          <textarea name="projects" value={form.projects} onChange={change} />
        </label>
        <label>
          Certifications JSON
          <textarea
            name="certifications"
            value={form.certifications}
            onChange={change}
          />
        </label>
        <label>
          Career preferences JSON
          <textarea
            name="career_preferences"
            value={form.career_preferences}
            onChange={change}
          />
        </label>
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : selectedId ? "Save profile" : "Create profile"}
        </button>
      </form>
      {selectedId && (
        <>
          <div className="platform-form">
            <label>
              Upload resume PDF or TXT
              <input
                type="file"
                accept=".pdf,.txt"
                onChange={uploadResume}
                disabled={busy}
              />
            </label>
            <p>
              Text is extracted in this browser. Saving a version sends the
              extracted text and file name to the RoleSync server and stores
              them in this profile's resume history. The original file is not
              sent by this save action.
            </p>
          </div>
          <button
            className="secondary"
            onClick={importLegacyData}
            disabled={busy}
          >
            Import legacy browser data
          </button>
          <h3>Resume versions</h3>
          {versions.length === 0 ? (
            <p>No resume versions yet.</p>
          ) : (
            <div className="platform-job-list">
              {versions.map((version) => (
                <div className="platform-job" key={version.id}>
                  <div>
                    <b>{version.fileName}</b>
                    <span>
                      {new Date(version.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <Badge status={version.isActive ? "active" : "saved"} />
                  <div>
                    {!version.isActive && (
                      <button onClick={() => activateVersion(version.id)}>
                        Activate
                      </button>
                    )}
                    {!version.isActive && (
                      <button
                        className="danger"
                        onClick={() => deleteVersion(version.id)}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          <h3>Analysis history</h3>
          {analyses.length === 0 ? (
            <p>No analyses saved yet.</p>
          ) : (
            <div className="platform-job-list">
              {analyses.map((analysis) => (
                <div className="platform-job" key={analysis.id}>
                  <div>
                    <b>{analysis.jobTitle}</b>
                    <span>
                      {analysis.companyName || "No company"} ·{" "}
                      {analysisScoreLabel(analysis)} ·{" "}
                      {new Date(analysis.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
          <button
            className="secondary danger"
            onClick={archiveProfile}
            disabled={busy}
          >
            Archive profile
          </button>
        </>
      )}
      {message && (
        <p className="platform-success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="platform-error" role="alert">
          {error}
        </p>
      )}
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
    Promise.all([api.recruiterPublishedJobs(), api.seekerApplications()])
      .then(([jobResult, applicationResult]) => {
        setJobs(jobResult.jobs || []);
        setApplications(applicationResult.applications || []);
      })
      .catch((caught) => {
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
      await api.applyForJob(
        selected.id,
        selected.recruiterId || "",
        coverLetter,
        profileId,
      );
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
        {jobs.length === 0 ? (
          <p>No recruiter jobs are available yet.</p>
        ) : (
          <div className="platform-job-list">
            {jobs.map((job) => (
              <div className="platform-job" key={job.id}>
                <div>
                  <b>{job.title}</b>
                  <span>
                    {job.company || "Recruiter"} · {job.location} ·{" "}
                    {job.employmentType || "full_time"}
                  </span>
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
        {message && (
          <p className="platform-success" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="platform-error" role="alert">
            {error}
          </p>
        )}
      </section>
      <section className="platform-panel">
        <h2>Your applications</h2>
        {applications.length === 0 ? (
          <p>You have not applied to any jobs yet.</p>
        ) : (
          <div className="platform-job-list">
            {applications.map((item) => (
              <div className="platform-job" key={item.id}>
                <div>
                  <b>{item.job?.title || "Recruiter job"}</b>
                  <span>
                    {item.job?.company || item.job?.location || "Recruiter"}
                  </span>
                </div>
                <Badge status={item.status} />
                <select
                  value={item.status}
                  onChange={(event) =>
                    updateApplicationStatus(item.id, event.target.value)
                  }
                >
                  <option value={item.status}>{item.status}</option>
                  {item.status !== "withdrawn" && (
                    <option value="withdrawn">Withdraw application</option>
                  )}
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
        current.map((item) => (item.id === jobId ? { ...item, status } : item)),
      );
    } catch (caught) {
      setError(caught.message || "Could not moderate this job.");
    }
  }
  useEffect(() => {
    if (user.role !== "admin") return;
    api
      .adminDashboard()
      .then(setData)
      .catch((caught) =>
        setError(caught.message || "Could not load platform metrics."),
      );
    api
      .adminUsers()
      .then((result) => setUsers(result.users || []))
      .catch((caught) =>
        setError(caught.message || "Could not load platform users."),
      );
    api
      .adminJobs()
      .then((result) => setJobs(result.jobs || []))
      .catch((caught) =>
        setError(caught.message || "Could not load platform jobs."),
      );
    api
      .adminApplications()
      .then((result) => setApplications(result.applications || []))
      .catch((caught) =>
        setError(caught.message || "Could not load platform applications."),
      );
  }, [user.role]);
  return (
    <div className="platform-dashboard">
      <div className="platform-heading">
        <div>
          <span>Signed in as {user.role.replace("_", " ")}</span>
          <h1>{user.name}</h1>
        </div>
        <button className="secondary" onClick={onLogout}>
          Sign out
        </button>
      </div>
      {user.role === "job_seeker" && (
        <JobSeekerTools onProfileChange={onProfileChange} />
      )}
      {user.role === "recruiter" && <RecruiterTools />}
      {user.role === "admin" && (
        <>
          <section className="platform-panel">
            <h2>Platform dashboard</h2>
            {error && (
              <p className="platform-error" role="alert">
                {error}
              </p>
            )}
            {data ? (
              <div className="platform-stats">
                {Object.entries(data).map(([key, value]) => (
                  <div key={key}>
                    <b>{value}</b>
                    <span>{key.replace(/([A-Z])/g, " $1").trim()}</span>
                  </div>
                ))}
              </div>
            ) : (
              !error && <p>Loading platform metrics…</p>
            )}
          </section>
          <section className="platform-panel">
            <h2>Users and recruiters</h2>
            {users.length === 0 ? (
              <p>No registered users found.</p>
            ) : (
              <div className="platform-table">
                {users.map((item) => (
                  <div className="platform-row" key={item.id}>
                    <div>
                      <b>{item.name}</b>
                      <span>{item.email}</span>
                    </div>
                    <span>{item.role.replace("_", " ")}</span>
                    <span>
                      {item.recruiterProfile?.companyName ||
                        item.accountStatus ||
                        "active"}
                    </span>
                    <select
                      value={item.accountStatus || "active"}
                      onChange={(event) =>
                        setUserStatus(item.id, event.target.value)
                      }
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
            {jobs.length === 0 ? (
              <p>No jobs published yet.</p>
            ) : (
              <div className="platform-table">
                {jobs.map((item) => (
                  <div className="platform-row" key={item.id}>
                    <div>
                      <b>{item.title}</b>
                      <span>{item.company || item.location}</span>
                    </div>
                    <span>{item.source}</span>
                    <Badge status={item.status} />
                    <select
                      value={item.status}
                      onChange={(event) =>
                        moderateJob(item.id, event.target.value)
                      }
                    >
                      {["published", "paused", "closed", "rejected"].map(
                        (status) => (
                          <option key={status} value={status}>
                            {status}
                          </option>
                        ),
                      )}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="platform-panel">
            <h2>Applications</h2>
            {applications.length === 0 ? (
              <p>No applications submitted yet.</p>
            ) : (
              <div className="platform-table">
                {applications.map((item) => (
                  <div className="platform-row" key={item.id}>
                    <div>
                      <b>{item.applicant?.name || item.userId}</b>
                      <span>{item.job?.title || item.jobId}</span>
                    </div>
                    <Badge status={item.status} />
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
  if (loading)
    return (
      <div className="platform-page">
        <p>Checking session…</p>
      </div>
    );
  if (user)
    return (
      <div className="platform-page">
        <RoleDashboard
          user={user}
          onLogout={logout}
          onProfileChange={onProfileChange}
        />
      </div>
    );
  return (
    <div className="platform-page">
      <section className="platform-auth">
        <div>
          <span className="brand-kicker">Secure account</span>
          <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p>
            Job seekers and recruiters each get a dedicated workspace built
            around how they work.
          </p>
          <ul className="platform-benefits">
            <li>
              <ShieldCheck />
              Choose whether to save résumé text online
            </li>
            <li>
              <Target />
              Understand how well you fit every role
            </li>
            <li>
              <BriefcaseBusiness />
              Track every application in one place
            </li>
          </ul>
        </div>
        <div className="platform-auth-box">
          <div className="platform-tabs">
            <button
              className={mode === "login" ? "active" : ""}
              onClick={() => setMode("login")}
            >
              Sign in
            </button>
            <button
              className={mode === "register" ? "active" : ""}
              onClick={() => setMode("register")}
            >
              Register
            </button>
          </div>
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
