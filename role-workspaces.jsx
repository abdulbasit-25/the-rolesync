import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  BriefcaseBusiness,
  ChartNoAxesColumn,
  CircleUserRound,
  FileText,
  Gauge,
  Menu,
  MessagesSquare,
  Plus,
  ScanLine,
  Route,
  Search,
  Settings,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import { formatLabel } from "./format-label";
import { CareerIntelligence } from "./intelligence";
import { CareerProfileWorkspace, JobSeekerTools } from "./platform";
import { rankJobs } from "./ranking";
import "./role-workspaces.css";

const RECRUITER_NAV = [
  ["Workspace", [["dashboard", "Overview", Gauge]]],
  [
    "Hiring",
    [
      ["jobs", "My jobs", BriefcaseBusiness],
      ["jobs-new", "Create job", Plus],
      ["applicants", "Applicants", Users],
      ["interviews", "Interviews", Bell],
    ],
  ],
  [
    "Company",
    [
      ["company", "Company profile", CircleUserRound],
      ["analytics", "Hiring analytics", ChartNoAxesColumn],
    ],
  ],
  [
    "Account",
    [
      ["notifications", "Notifications", Bell],
      ["settings", "Account settings", Settings],
    ],
  ],
];

const CANDIDATE_NAV = [
  ["Workspace", [["dashboard", "Overview", Gauge]]],
  ["Profile", [["profile", "Profile and resumes", CircleUserRound]]],
  [
    "Find work",
    [
      ["jobs", "Find jobs", Search],
      ["saved-jobs", "Saved jobs", BriefcaseBusiness],
      ["applications", "Applications", FileText],
    ],
  ],
  [
    "Career tools",
    [
      ["resume-analysis", "Resume analysis", ScanLine],
      ["job-analysis", "Job analysis", Sparkles],
      ["career-gap", "Career gap", Target],
      ["roadmap", "Career roadmap", Route],
      ["resume-evolution", "Resume evolution", FileText],
      ["interview-prep", "Interview preparation", MessagesSquare],
    ],
  ],
  [
    "Account",
    [
      ["notifications", "Notifications", Bell],
      ["settings", "Account settings", Settings],
    ],
  ],
];

function WorkspaceLayout({
  user,
  role,
  page,
  onNavigate,
  onLogout,
  children,
  profiles = [],
  profileId = "",
  loadingProfiles = false,
  profileError = "",
  onProfileChange,
}) {
  const [open, setOpen] = useState(false);
  const nav = role === "recruiter" ? RECRUITER_NAV : CANDIDATE_NAV;
  const navItems = nav.flatMap(([, items]) => items);
  const title = navItems.find(([route]) => route === page)?.[1] || "Workspace";
  return (
    <div className={`role-workspace ${role}`}>
      <aside className={open ? "role-sidebar open" : "role-sidebar"}>
        <button
          className="role-brand"
          onClick={() => {
            setOpen(false);
            onNavigate("dashboard");
          }}
        >
          <span>RS</span>
          <b>RoleSync</b>
        </button>
        <button
          className="role-sidebar-close"
          onClick={() => setOpen(false)}
          aria-label="Close navigation"
        >
          <X />
        </button>
        <nav aria-label={`${role} workspace`}>
          {nav.map(([section, items]) => (
            <section className="role-nav-group" key={section}>
              <span className="role-nav-label">{section}</span>
              {items.map(([route, label, Icon]) => (
                <button
                  key={route}
                  className={page === route ? "active" : ""}
                  aria-current={page === route ? "page" : undefined}
                  title={label}
                  onClick={() => {
                    setOpen(false);
                    onNavigate(route);
                  }}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </section>
          ))}
        </nav>
        <button
          className="role-account"
          type="button"
          aria-label="Open account settings"
          onClick={() => {
            setOpen(false);
            onNavigate("settings");
          }}
        >
          <CircleUserRound />
          <div>
            <b>{user.name}</b>
            <span>{role === "recruiter" ? "Recruiter" : "Job seeker"}</span>
          </div>
          <Settings />
        </button>
      </aside>
      <div className="role-main">
        <header className="role-header">
          <button
            className="role-mobile-menu"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>
          <div>
            <span>
              {role === "recruiter"
                ? "Recruiter workspace"
                : "Candidate workspace"}
            </span>
            <h1>{title}</h1>
          </div>
          {role === "candidate" && (
            <label className="role-active-profile">
              <span>Active profile</span>
              <select
                aria-label="Active career profile"
                value={profileId}
                onChange={(event) => onProfileChange(event.target.value)}
                disabled={loadingProfiles || !profiles.length}
              >
                {profiles.length ? (
                  profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.name}
                    </option>
                  ))
                ) : (
                  <option value="">No profile available</option>
                )}
              </select>
              {profileError && (
                <span className="role-profile-error" role="alert">
                  {profileError}
                </span>
              )}
            </label>
          )}
          <button className="role-logout" onClick={onLogout}>
            Log out
          </button>
        </header>
        <main>{children}</main>
      </div>
      {open && (
        <button
          className="role-backdrop"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function Loading() {
  return (
    <div className="role-loading" aria-label="Loading">
      <span />
      <span />
      <span />
    </div>
  );
}

function ErrorState({ error, retry }) {
  return (
    <div className="role-error" role="alert">
      <b>Could not load this workspace section.</b>
      <span>{error}</span>
      {retry && <button onClick={retry}>Retry</button>}
    </div>
  );
}

function StatGrid({ items }) {
  return (
    <section className="role-stat-grid">
      {items.map(([label, value]) => (
        <div key={label}>
          <span>{label}</span>
          <b>{value ?? 0}</b>
        </div>
      ))}
    </section>
  );
}

function RecruiterDashboard({ onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    setError("");
    try {
      setData(await api.recruiterOverview());
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} retry={load} />;
  const totals = data.totals || {};
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Hiring overview</span>
          <h2>Recruiter dashboard</h2>
          <p>Activity from jobs and applicants you own.</p>
        </div>
        <button className="role-primary" onClick={() => onNavigate("jobs-new")}>
          <Plus /> Create job
        </button>
      </section>
      <StatGrid
        items={[
          ["Total jobs", totals.jobs],
          ["Published", totals.publishedJobs],
          ["Drafts", totals.draftJobs],
          ["Closed", totals.closedJobs],
          ["Applicants", totals.applicants],
          ["New applicants", totals.newApplicants],
          ["Under review", totals.underReview],
          ["Shortlisted", totals.shortlisted],
          ["Interviews", totals.interviews],
          ["Hired", totals.hired],
        ]}
      />
      <section className="role-grid">
        <div className="role-panel">
          <h3>Recent jobs</h3>
          {(data.recentJobs || []).length ? (
            data.recentJobs.map((job) => (
              <div className="role-list-row" key={job.id}>
                <div>
                  <b>{job.title}</b>
                  <span>{job.location || "Location not set"}</span>
                </div>
                <span className={`role-badge ${job.status}`}>{formatLabel(job.status)}</span>
              </div>
            ))
          ) : (
            <p className="role-empty">No jobs posted yet.</p>
          )}
        </div>
        <div className="role-panel">
          <h3>Hiring pipeline</h3>
          {Object.entries(data.applicationStatusCounts || {}).map(
            ([key, count]) => (
              <div className="role-list-row" key={key}>
                <b>{formatLabel(key)}</b>
                <span>{count}</span>
              </div>
            ),
          )}
          {!Object.keys(data.applicationStatusCounts || {}).length && (
            <p className="role-empty">No applicants yet.</p>
          )}
        </div>
        <div className="role-panel">
          <h3>Recent applicants</h3>
          {(data.recentApplications || []).map((application) => (
            <div className="role-list-row" key={application.id}>
              <div>
                <b>{application.applicant?.name || "Candidate"}</b>
                <span>{application.applicant?.email || ""}</span>
              </div>
              <span>{formatLabel(application.status)}</span>
            </div>
          ))}
          {!data.recentApplications?.length && (
            <p className="role-empty">No recent applicants.</p>
          )}
        </div>
      </section>
      <section className="role-actions">
        <button onClick={() => onNavigate("jobs-new")}>
          <Plus /> Create a job
        </button>
        <button onClick={() => onNavigate("applicants")}>
          <Users /> View applicants
        </button>
        <button onClick={() => onNavigate("company")}>
          <CircleUserRound /> Edit company profile
        </button>
      </section>
    </div>
  );
}

function RecruiterJobs({ page, onNavigate }) {
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    location: "",
    employment_type: "full_time",
    experience_level: "any",
    required_skills: "",
    preferred_skills: "",
    salary: "",
    application_url: "",
    application_instructions: "",
    remote_mode: "on_site",
    status: "draft",
  });
  const [editingId, setEditingId] = useState("");
  async function load() {
    setLoading(true);
    setError("");
    try {
      setJobs((await api.recruiterJobs()).jobs || []);
    } catch (caught) {
      setError(caught.message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    load();
  }, []);
  useEffect(() => {
    if (page === "jobs-edit") {
      const id = window.location.pathname.split("/").at(-2);
      const current = jobs.find((job) => job.id === id);
      if (current) {
        setEditingId(id);
        setForm({
          title: current.title || "",
          description: current.description || "",
          location: current.location || "",
          employment_type: current.employmentType || "full_time",
          experience_level: current.experienceLevel || "any",
          required_skills: (current.requiredSkills || []).join(", "),
          preferred_skills: (current.preferredSkills || []).join(", "),
          salary: current.salary || "",
          application_url: current.applicationUrl || "",
          application_instructions: current.applicationInstructions || "",
          remote_mode: current.remoteMode || "on_site",
          status: current.status || "draft",
        });
      }
    }
  }, [page, jobs]);
  const visible = useMemo(
    () =>
      jobs.filter(
        (job) =>
          job.title?.toLowerCase().includes(query.toLowerCase()) &&
          (!status || job.status === status),
      ),
    [jobs, query, status],
  );
  function change(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }
  async function save(event) {
    event.preventDefault();
    const payload = {
      ...form,
      required_skills: form.required_skills
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      preferred_skills: form.preferred_skills
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      application_url: form.application_url || null,
    };
    try {
      if (editingId) await api.updateJob(editingId, payload);
      else await api.createJob(payload);
      setForm({
        title: "",
        description: "",
        location: "",
        employment_type: "full_time",
        experience_level: "any",
        required_skills: "",
        preferred_skills: "",
        salary: "",
        application_url: "",
        application_instructions: "",
        remote_mode: "on_site",
        status: "draft",
      });
      setEditingId("");
      await load();
      onNavigate("jobs");
    } catch (caught) {
      setError(caught.message);
    }
  }
  async function setJobStatus(job, next) {
    try {
      await api.updateJobStatus(job.id, next);
      setJobs((current) =>
        current.map((item) =>
          item.id === job.id ? { ...item, status: next } : item,
        ),
      );
    } catch (caught) {
      setError(caught.message);
    }
  }
  async function remove(job) {
    if (!window.confirm(`Delete "${job.title}"?`)) return;
    try {
      await api.deleteJob(job.id);
      setJobs((current) => current.filter((item) => item.id !== job.id));
    } catch (caught) {
      setError(caught.message);
    }
  }
  if (page === "jobs-new" || page === "jobs-edit") {
    return (
      <div className="role-page">
        <section className="role-page-head">
          <div>
            <span>Job posting</span>
            <h2>{editingId ? "Edit job" : "Create a job"}</h2>
          </div>
        </section>
        <form className="role-form" onSubmit={save}>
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
            Job description
            <textarea
              name="description"
              value={form.description}
              onChange={change}
              required
            />
          </label>
          <div className="role-form-grid">
            <label>
              Employment type
              <select
                name="employment_type"
                value={form.employment_type}
                onChange={change}
              >
                <option value="full_time">Full time</option>
                <option value="part_time">Part time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </label>
            <label>
              Workplace
              <select
                name="remote_mode"
                value={form.remote_mode}
                onChange={change}
              >
                <option value="on_site">On-site</option>
                <option value="hybrid">Hybrid</option>
                <option value="remote">Remote</option>
              </select>
            </label>
            <label>
              Experience
              <select
                name="experience_level"
                value={form.experience_level}
                onChange={change}
              >
                <option value="any">Any</option>
                <option value="entry">Entry</option>
                <option value="mid">Mid</option>
                <option value="senior">Senior</option>
                <option value="lead">Lead</option>
              </select>
            </label>
            <label>
              Publication status
              <select name="status" value={form.status} onChange={change}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="closed">Closed</option>
              </select>
            </label>
          </div>
          <label>
            Required skills
            <input
              name="required_skills"
              value={form.required_skills}
              onChange={change}
              placeholder="Python, FastAPI"
            />
          </label>
          <label>
            Preferred skills
            <input
              name="preferred_skills"
              value={form.preferred_skills}
              onChange={change}
            />
          </label>
          <label>
            Salary
            <input name="salary" value={form.salary} onChange={change} />
          </label>
          <label>
            Application URL
            <input
              name="application_url"
              type="url"
              value={form.application_url}
              onChange={change}
            />
          </label>
          <label>
            Application instructions
            <textarea
              name="application_instructions"
              value={form.application_instructions}
              onChange={change}
            />
          </label>
          {error && <p className="role-error-text">{error}</p>}
          <button className="role-primary" type="submit">
            Save job
          </button>
        </form>
      </div>
    );
  }
  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} retry={load} />;
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Job management</span>
          <h2>My jobs</h2>
        </div>
        <button className="role-primary" onClick={() => onNavigate("jobs-new")}>
          <Plus /> Create job
        </button>
      </section>
      <div className="role-toolbar">
        <label>
          <Search />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search jobs"
          />
        </label>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="closed">Closed</option>
        </select>
      </div>
      <div className="role-table">
        <div className="role-table-head">
          <b>Job</b>
          <b>Status</b>
          <b>Actions</b>
        </div>
        {visible.map((job) => (
          <div className="role-table-row" key={job.id}>
            <div>
              <b>{job.title}</b>
              <span>
                {job.location} · {job.applicationCount || 0} applicants
              </span>
            </div>
            <span className={`role-badge ${job.status}`}>{formatLabel(job.status)}</span>
            <div className="role-row-actions">
              <button
                onClick={() =>
                  onNavigate("jobs-edit", `/recruiter/jobs/${job.id}/edit`)
                }
              >
                Edit
              </button>
              {job.status === "draft" && (
                <button onClick={() => setJobStatus(job, "published")}>
                  Publish
                </button>
              )}
              {job.status === "published" && (
                <button onClick={() => setJobStatus(job, "closed")}>
                  Close
                </button>
              )}
              {job.status === "closed" && (
                <button onClick={() => setJobStatus(job, "published")}>
                  Reopen
                </button>
              )}
              <button className="danger" onClick={() => remove(job)}>
                Delete
              </button>
            </div>
          </div>
        ))}
        {!visible.length && (
          <p className="role-empty">No jobs match these filters.</p>
        )}
      </div>
    </div>
  );
}

function RecruiterApplicants({ jobId = "", onNavigate }) {
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  async function load() {
    setError("");
    try {
      setApplications((await api.recruiterApplicants()).applications || []);
    } catch (caught) {
      setError(caught.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function update(application, next) {
    try {
      await api.recruiterUpdateApplication(application.id, next);
      setApplications((current) =>
        current.map((item) =>
          item.id === application.id ? { ...item, status: next } : item,
        ),
      );
    } catch (caught) {
      setError(caught.message);
    }
  }
  const visible = applications.filter(
    (item) =>
      `${item.applicant?.name || ""} ${item.applicant?.email || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (!status || item.status === status) &&
      (!jobId || item.job?.id === jobId),
  );
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Applicant management</span>
          <h2>Applicants</h2>
        </div>
      </section>
      <div className="role-toolbar">
        <label>
          <Search />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search candidate"
          />
        </label>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="applied">Applied</option>
          <option value="under_review">Under review</option>
          <option value="shortlisted">Shortlisted</option>
          <option value="interview">Interview</option>
          <option value="offered">Offered</option>
          <option value="hired">Hired</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>
      {error && <ErrorState error={error} retry={load} />}
      <div className="role-applicant-grid">
        {visible.map((application) => (
          <article className="role-panel" key={application.id}>
            <div>
              <b>{application.applicant?.name || "Candidate"}</b>
              <span>{application.applicant?.email}</span>
            </div>
            <p>{application.job?.title || "Job"}</p>
            <span className={`role-badge ${application.status}`}>
              {formatLabel(application.status)}
            </span>
            <select
              value={application.status}
              onChange={(event) => update(application, event.target.value)}
            >
              <option value="applied">Applied</option>
              <option value="under_review">Under review</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="interview">Interview</option>
              <option value="offered">Offered</option>
              <option value="hired">Hired</option>
              <option value="rejected">Rejected</option>
            </select>
            <button
              className="role-link"
              onClick={() =>
                onNavigate(
                  "applicant-detail",
                  `/recruiter/applications/${application.id}`,
                )
              }
            >
              View candidate details
            </button>
          </article>
        ))}
      </div>
      {!visible.length && (
        <p className="role-empty">No applicants match these filters.</p>
      )}
    </div>
  );
}

function RecruiterApplicantDetail({ applicationId, onNavigate }) {
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setDetail(await api.recruiterApplicationDetail(applicationId));
    } catch (caught) {
      setError(caught.message || "Could not load applicant details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [applicationId]);

  async function updateStatus(status) {
    try {
      await api.recruiterUpdateApplication(applicationId, status);
      await load();
    } catch (caught) {
      setError(caught.message || "Could not update application status.");
    }
  }

  if (loading) return <Loading />;
  if (error) return <ErrorState error={error} retry={load} />;
  if (!detail) return <p className="role-empty">Applicant not found.</p>;

  const application = detail.application || {};
  const profile = detail.profile || {};
  const history = detail.statusHistory || [];
  const resume = detail.resume;

  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Applicant details</span>
          <h2>{detail.applicant?.name || "Candidate"}</h2>
          <p>{detail.applicant?.email || ""}</p>
        </div>
        <button className="role-primary" onClick={() => onNavigate("applicants")}>
          Back to applicants
        </button>
      </section>
      <section className="role-detail-grid">
        <div className="role-panel">
          <h3>Application</h3>
          <dl className="role-detail-list">
            <div><dt>Job</dt><dd>{detail.job?.title || "Job"}</dd></div>
            <div><dt>Company</dt><dd>{detail.job?.company || "Not provided"}</dd></div>
            <div><dt>Applied</dt><dd>{application.appliedAt ? new Date(application.appliedAt).toLocaleString() : "Not recorded"}</dd></div>
            <div><dt>Compatibility</dt><dd>{application.compatibilityScore ?? "Not analyzed"}</dd></div>
            <div><dt>Resume version</dt><dd>{application.resumeVersionId || "Not selected"}</dd></div>
          </dl>
          <label className="role-detail-control">
            Application status
            <select
              value={application.status || "applied"}
              onChange={(event) => updateStatus(event.target.value)}
            >
              {[
                "applied",
                "under_review",
                "shortlisted",
                "interview",
                "offered",
                "hired",
                "rejected",
                "withdrawn",
              ].map((status) => (
                <option key={status} value={status}>{formatLabel(status)}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="role-panel">
          <h3>Career profile</h3>
          <p>{profile.headline || profile.bio || "No professional summary provided."}</p>
          <b>Skills</b>
          <div className="role-chip-list">
            {(profile.skills || []).map((skill) => (
              <span className="role-chip" key={skill}>{skill}</span>
            ))}
          </div>
          {!profile.skills?.length && <p className="role-empty">No skills recorded.</p>}
          <b>Experience</b>
          {(profile.experience || []).map((item, index) => (
            <p key={index}>{typeof item === "string" ? item : JSON.stringify(item)}</p>
          ))}
          {!profile.experience?.length && <p className="role-empty">No experience recorded.</p>}
          <b>Education</b>
          {(profile.education || []).map((item, index) => (
            <p key={index}>{typeof item === "string" ? item : JSON.stringify(item)}</p>
          ))}
          {!profile.education?.length && <p className="role-empty">No education recorded.</p>}
        </div>
        <div className="role-panel">
          <h3>Submitted resume</h3>
          {resume ? (
            <>
              <b>{resume.fileName || resume.versionLabel || "Resume"}</b>
              <p>{resume.extractedText || "No extracted text is available."}</p>
            </>
          ) : (
            <p className="role-empty">No resume was submitted with this application.</p>
          )}
        </div>
        <div className="role-panel">
          <h3>Status history</h3>
          {history.map((item, index) => (
            <div className="role-list-row" key={`${item.changedAt}-${index}`}>
              <div>
                <b>{formatLabel(item.status || item.newStatus || "Status changed")}</b>
                <span>
                  {item.changedAt ? new Date(item.changedAt).toLocaleString() : "Time not recorded"}
                  {item.changedByName ? ` · ${item.changedByName}` : ""}
                </span>
                {item.note && <span>{item.note}</span>}
              </div>
              {item.previousStatus && (
                <span>From {formatLabel(item.previousStatus)}</span>
              )}
            </div>
          ))}
          {!history.length && <p className="role-empty">No status history recorded.</p>}
        </div>
      </section>
    </div>
  );
}

function RecruiterInterviews() {
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState({
    application_id: "",
    scheduled_at: "",
    interview_type: "video",
    meeting_link: "",
    interviewer_name: "",
    notes: "",
  });
  const [error, setError] = useState("");
  async function load() {
    setError("");
    try {
      const [result, applicants] = await Promise.all([
        api.recruiterInterviews(),
        api.recruiterApplicants(),
      ]);
      setInterviews(result.interviews || []);
      setApplications(applicants.applications || []);
    } catch (caught) {
      setError(caught.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function save(event) {
    event.preventDefault();
    try {
      await api.createRecruiterInterview({
        ...form,
        meeting_link: form.meeting_link || null,
      });
      setForm({
        application_id: "",
        scheduled_at: "",
        interview_type: "video",
        meeting_link: "",
        interviewer_name: "",
        notes: "",
      });
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  }
  async function changeStatus(interview, next) {
    try {
      await api.updateRecruiterInterview(interview.id, { status: next });
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  }
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Interview management</span>
          <h2>Interviews</h2>
          <p>Scheduling is saved internally; no email invitation is sent.</p>
        </div>
      </section>
      <form className="role-form" onSubmit={save}>
        <label>
          Application
          <select
            required
            value={form.application_id}
            onChange={(event) =>
              setForm({ ...form, application_id: event.target.value })
            }
          >
            <option value="">Select applicant</option>
            {applications.map((item) => (
              <option key={item.id} value={item.id}>
                {item.applicant?.name || "Candidate"} · {item.job?.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Date and time
          <input
            required
            type="datetime-local"
            value={form.scheduled_at}
            onChange={(event) =>
              setForm({ ...form, scheduled_at: event.target.value })
            }
          />
        </label>
        <label>
          Interview type
          <select
            value={form.interview_type}
            onChange={(event) =>
              setForm({ ...form, interview_type: event.target.value })
            }
          >
            <option value="video">Video</option>
            <option value="phone">Phone</option>
            <option value="onsite">On-site</option>
            <option value="assessment">Assessment</option>
          </select>
        </label>
        <label>
          Meeting link
          <input
            type="url"
            value={form.meeting_link}
            onChange={(event) =>
              setForm({ ...form, meeting_link: event.target.value })
            }
          />
        </label>
        <label>
          Interviewer
          <input
            value={form.interviewer_name}
            onChange={(event) =>
              setForm({ ...form, interviewer_name: event.target.value })
            }
          />
        </label>
        <label>
          Private notes
          <textarea
            value={form.notes}
            onChange={(event) =>
              setForm({ ...form, notes: event.target.value })
            }
          />
        </label>
        <button className="role-primary" type="submit">
          Schedule interview
        </button>
      </form>
      {error && <ErrorState error={error} retry={load} />}
      <section className="role-panel">
        <h3>Scheduled interviews</h3>
        {interviews.map((item) => (
          <div className="role-list-row" key={item.id}>
            <div>
              <b>{item.interviewType}</b>
              <span>{new Date(item.scheduledAt).toLocaleString()}</span>
            </div>
            <select
              value={item.status}
              onChange={(event) => changeStatus(item, event.target.value)}
            >
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="rescheduled">Rescheduled</option>
            </select>
          </div>
        ))}
      </section>
    </div>
  );
}

function RecruiterCompany() {
  const [form, setForm] = useState({
    companyName: "",
    companyDescription: "",
    companyWebsite: "",
    industry: "",
    location: "",
    companySize: "",
    contactEmail: "",
    contactPhone: "",
  });
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .recruiterCompany()
      .then((profile) =>
        setForm((current) => ({
          ...current,
          companyName: profile.companyName || "",
          companyDescription: profile.companyDescription || "",
          companyWebsite: profile.companyWebsite || "",
          industry: profile.industry || "",
          location: profile.location || "",
          companySize: profile.companySize || "",
          contactEmail: profile.contactEmail || "",
          contactPhone: profile.contactPhone || "",
        })),
      )
      .catch((caught) => setError(caught.message));
  }, []);
  async function save(event) {
    event.preventDefault();
    try {
      await api.updateRecruiterCompany(form);
      setError("");
    } catch (caught) {
      setError(caught.message);
    }
  }
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Employer identity</span>
          <h2>Company profile</h2>
        </div>
      </section>
      <form className="role-form" onSubmit={save}>
        {Object.entries(form).map(([key, value]) => (
          <label key={key}>
            {key
              .replace(/([A-Z])/g, " $1")
              .replace(/^./, (s) => s.toUpperCase())}
            <input
              name={key}
              value={value || ""}
              onChange={(event) =>
                setForm({ ...form, [key]: event.target.value })
              }
            />
          </label>
        ))}
        <button className="role-primary" type="submit">
          Save company profile
        </button>
      </form>
      {error && <ErrorState error={error} />}
    </div>
  );
}

function RecruiterAnalytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api
      .recruiterAnalytics()
      .then(setData)
      .catch((caught) => setError(caught.message));
  }, []);
  if (error) return <ErrorState error={error} />;
  if (!data) return <Loading />;
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Real database records</span>
          <h2>Hiring analytics</h2>
        </div>
      </section>
      <StatGrid
        items={[
          ["Applications", data.hiringConversion?.applications],
          ["Hired", data.hiringConversion?.hired],
          [
            "Conversion",
            `${data.hiringConversion?.applications ? Math.round((data.hiringConversion.hired / data.hiringConversion.applications) * 100) : 0}%`,
          ],
        ]}
      />
      <section className="role-panel">
        <h3>Applications per job</h3>
        {data.applicationsPerJob?.map((item) => (
          <div className="role-list-row" key={item.jobId}>
            <b>{item.title}</b>
            <span>{item.count}</span>
          </div>
        ))}
      </section>
    </div>
  );
}

function RecruiterNotifications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  async function load() {
    try {
      setItems((await api.recruiterNotifications()).notifications || []);
    } catch (caught) {
      setError(caught.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  async function markAll() {
    try {
      await api.recruiterMarkNotificationsRead();
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  }
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Recruitment activity</span>
          <h2>Notifications</h2>
        </div>
        <button className="role-primary" onClick={markAll}>
          Mark all read
        </button>
      </section>
      {error && <ErrorState error={error} retry={load} />}
      <section className="role-panel">
        {items.map((item) => (
          <div className="role-list-row" key={item.id}>
            <div>
              <b>{item.title || item.type}</b>
              <span>{item.message || ""}</span>
            </div>
            <span>{item.read ? "Read" : "Unread"}</span>
          </div>
        ))}
      </section>
    </div>
  );
}

function AccountSettings({ user, onLogout }) {
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Account security</span>
          <h2>Account settings</h2>
        </div>
      </section>
      <section className="role-panel">
        <div className="role-list-row">
          <div>
            <b>Name</b>
            <span>{user.name}</span>
          </div>
        </div>
        <div className="role-list-row">
          <div>
            <b>Role</b>
            <span>{formatLabel(user.role)}</span>
          </div>
        </div>
        <div className="role-list-row">
          <div>
            <b>Session</b>
            <span>Secure HTTP-only session cookie</span>
          </div>
        </div>
        <button className="role-primary" onClick={onLogout}>
          Log out of this account
        </button>
      </section>
    </div>
  );
}

export function RecruiterWorkspace({ user, page, onNavigate, onLogout }) {
  const jobApplicantsMatch = window.location.pathname.match(
    /^\/recruiter\/jobs\/([^/]+)\/applicants$/,
  );
  const applicationDetailMatch = window.location.pathname.match(
    /^\/recruiter\/applications\/([^/]+)$/,
  );
  let content;
  if (page === "dashboard")
    content = <RecruiterDashboard onNavigate={onNavigate} />;
  else if (["jobs", "jobs-new", "jobs-edit"].includes(page))
    content = <RecruiterJobs page={page} onNavigate={onNavigate} />;
  else if (page === "applicants")
    content = (
      <RecruiterApplicants
        jobId={jobApplicantsMatch?.[1] || ""}
        onNavigate={onNavigate}
      />
    );
  else if (page === "applicant-detail")
    content = (
      <RecruiterApplicantDetail
        applicationId={applicationDetailMatch?.[1] || ""}
        onNavigate={onNavigate}
      />
    );
  else if (page === "interviews") content = <RecruiterInterviews />;
  else if (page === "company") content = <RecruiterCompany />;
  else if (page === "analytics") content = <RecruiterAnalytics />;
  else if (page === "notifications") content = <RecruiterNotifications />;
  else if (page === "settings")
    content = <AccountSettings user={user} onLogout={onLogout} />;
  else content = <RecruiterDashboard onNavigate={onNavigate} />;
  return (
    <WorkspaceLayout
      user={user}
      role="recruiter"
      page={page === "applicant-detail" ? "applicants" : page}
      onNavigate={onNavigate}
      onLogout={onLogout}
    >
      {content}
    </WorkspaceLayout>
  );
}

function CandidateDashboard({ onNavigate, profileId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    api
      .candidateOverview(profileId)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((caught) => {
        if (active) setError(caught.message);
      });
    return () => {
      active = false;
    };
  }, [profileId]);
  if (error) return <ErrorState error={error} />;
  if (!data) return <Loading />;
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Career overview</span>
          <h2>Candidate dashboard</h2>
          <p>Progress from your real RoleSync records.</p>
        </div>
      </section>
      <StatGrid
        items={[
          ["Profile completion", `${data.profileCompletion}%`],
          ["Resumes", data.resumeCount],
          ["Jobs analyzed", data.jobsAnalyzed],
          ["Saved jobs", data.savedJobs],
          ["Applications", data.applications],
          ["Roadmap progress", `${data.roadmapProgress}%`],
        ]}
      />
      <section className="role-grid">
        <div className="role-panel">
          <h3>Recent applications</h3>
          {(data.recentApplications || []).map((item) => {
            const appliedAt = item.appliedAt
              ? new Date(item.appliedAt).toLocaleDateString()
              : "";
            return (
              <div className="role-list-row" key={item.id}>
                <div>
                  <b>{item.job?.title || "Job details unavailable"}</b>
                  <span>{item.job?.company || "Company not provided"}</span>
                </div>
                <span>
                  {formatLabel(item.status)}
                  {appliedAt ? ` · ${appliedAt}` : ""}
                </span>
              </div>
            );
          })}
        </div>
        <div className="role-panel">
          <h3>Quick actions</h3>
          <button className="role-link" onClick={() => onNavigate("resumes")}>
            Upload a resume
          </button>
          <button className="role-link" onClick={() => onNavigate("jobs")}>
            Find jobs
          </button>
          <button
            className="role-link"
            onClick={() => onNavigate("job-analysis")}
          >
            Analyze a job description
          </button>
          <button
            className="role-link"
            onClick={() => onNavigate("applications")}
          >
            View applications
          </button>
        </div>
      </section>
    </div>
  );
}

function CandidateNotifications() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");
  async function load() {
    try {
      setItems((await api.candidateNotifications()).notifications || []);
      setError("");
    } catch (caught) {
      setError(caught.message);
    }
  }
  useEffect(() => {
    api
      .candidateNotifications()
      .then((result) => setItems(result.notifications || []));
  }, []);
  async function markAll() {
    try {
      await api.candidateMarkNotificationsRead();
      await load();
    } catch (caught) {
      setError(caught.message);
    }
  }
  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>Career updates</span>
          <h2>Notifications</h2>
        </div>
        <button className="role-primary" onClick={markAll}>
          Mark all read
        </button>
      </section>
      {error && <ErrorState error={error} retry={load} />}
      <section className="role-panel">
        {items.map((item) => (
          <div className="role-list-row" key={item.id}>
            <div>
              <b>{item.title || item.type}</b>
              <span>{item.message || ""}</span>
            </div>
            <span>{item.read ? "Read" : "Unread"}</span>
          </div>
        ))}
      </section>
    </div>
  );
}

function CandidateJobDetail({
  jobId,
  onNavigate,
  selectedProfileId = "",
}) {
  const [job, setJob] = useState(null);
  const [profile, setProfile] = useState(null);
  const [profileId, setProfileId] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [applied, setApplied] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const [jobResult, profileResult] = await Promise.all([
        api.jobDetail(jobId),
        api.careerProfiles(),
      ]);
      const firstProfile =
        profileResult.profiles?.find(
          (item) => item.id === selectedProfileId,
        ) ||
        profileResult.profiles?.[0] ||
        null;
      setJob(jobResult);
      setProfile(firstProfile);
      setProfileId(firstProfile?.id || "");
    } catch (caught) {
      setError(caught.message || "Could not load job details.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [jobId, selectedProfileId]);

  const rankingProfile = useMemo(() => {
    const experienceText = (profile?.experience || [])
      .map((item) =>
        typeof item === "string" ? item : JSON.stringify(item),
      )
      .join(" ");
    const yearMatch = experienceText.match(/(\d+(?:\.\d+)?)\s*(?:\+)?\s*(?:years?|yrs?)\b/i);
    return {
      technicalSkills: profile?.skills || [],
      demonstratedSkills: profile?.skills || [],
      rawText: [
        profile?.headline,
        profile?.skills?.join(" "),
        experienceText,
        (profile?.education || []).map((item) => JSON.stringify(item)).join(" "),
        (profile?.projects || []).map((item) => JSON.stringify(item)).join(" "),
      ].filter(Boolean).join("\n"),
      experienceYears: yearMatch ? Number(yearMatch[1]) : null,
      experienceLevel: profile?.careerPreferences?.experienceLevel || "entry",
      education: (profile?.education || []).map((item) =>
        typeof item === "string" ? item : JSON.stringify(item),
      ),
    };
  }, [profile]);

  const ranked = useMemo(
    () => (job ? rankJobs([job], rankingProfile)[0] : null),
    [job, rankingProfile],
  );

  async function apply() {
    if (!profileId) {
      setError("Create a career profile before applying.");
      return;
    }
    setError("");
    try {
      await api.applyForJob(
        jobId,
        "",
        coverLetter,
        profileId,
        ranked?.compatibility,
      );
      setApplied(true);
    } catch (caught) {
      setError(caught.message || "Could not submit the application.");
    }
  }

  if (loading) return <Loading />;
  if (error && !job) return <ErrorState error={error} retry={load} />;
  if (!job) return <p className="role-empty">Job not found.</p>;

  return (
    <div className="role-page">
      <section className="role-page-head">
        <div>
          <span>RoleSync job</span>
          <h2>{job.title}</h2>
          <p>{job.company || "Company not provided"} · {job.location || "Location not provided"}</p>
        </div>
        <button className="role-primary" onClick={() => onNavigate("jobs")}>
          Back to job search
        </button>
      </section>
      {error && <ErrorState error={error} />}
      <section className="role-detail-grid">
        <div className="role-panel">
          <h3>Job details</h3>
          <dl className="role-detail-list">
            <div><dt>Employment</dt><dd>{formatLabel(job.employmentType || "Full time")}</dd></div>
            <div><dt>Workplace</dt><dd>{formatLabel(job.remoteMode || "On site")}</dd></div>
            <div><dt>Experience</dt><dd>{formatLabel(job.experienceLevel || "Any")}</dd></div>
            <div><dt>Salary</dt><dd>{job.salary || "Not provided"}</dd></div>
            <div><dt>Deadline</dt><dd>{job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString() : "Not provided"}</dd></div>
          </dl>
          <p>{job.description}</p>
          <b>Required skills</b>
          <div className="role-chip-list">
            {(job.requiredSkills || []).map((skill) => (
              <span className="role-chip" key={skill}>{skill}</span>
            ))}
          </div>
          {!job.requiredSkills?.length && <p className="role-empty">No required skills listed.</p>}
          <b>Preferred skills</b>
          <div className="role-chip-list">
            {(job.preferredSkills || []).map((skill) => (
              <span className="role-chip" key={skill}>{skill}</span>
            ))}
          </div>
          {!job.preferredSkills?.length && <p className="role-empty">No preferred skills listed.</p>}
        </div>
        <div className="role-panel">
          <h3>Rule-based compatibility</h3>
          <b className="role-score">{ranked?.compatibility ?? 0}%</b>
          <p>{ranked?.whyRecommended}</p>
          <b>Matched skills</b>
          <div className="role-chip-list">
            {(ranked?.matchedSkills || []).map((skill) => (
              <span className="role-chip matched" key={skill}>{skill}</span>
            ))}
          </div>
          {!ranked?.matchedSkills?.length && <p className="role-empty">No direct skill matches found.</p>}
          <b>Missing skills</b>
          <div className="role-chip-list">
            {(ranked?.missingSkills || []).map((skill) => (
              <span className="role-chip missing" key={skill}>{skill}</span>
            ))}
          </div>
          {!ranked?.missingSkills?.length && <p className="role-empty">No missing skills detected.</p>}
          <p>{ranked?.improvement}</p>
          <small>This score uses RoleSync's rule-based matching logic, not a model prediction.</small>
        </div>
        <div className="role-panel">
          <h3>Application</h3>
          {job.applicationUrl ? (
            <a className="role-primary" href={job.applicationUrl} target="_blank" rel="noreferrer">
              Open employer application
            </a>
          ) : (
            <>
              <label className="role-detail-control">
                Cover letter
                <textarea
                  value={coverLetter}
                  onChange={(event) => setCoverLetter(event.target.value)}
                  placeholder="Optional cover letter"
                />
              </label>
              <button className="role-primary" onClick={apply} disabled={applied}>
                {applied ? "Application submitted" : "Apply through RoleSync"}
              </button>
            </>
          )}
          {job.applicationInstructions && <p>{job.applicationInstructions}</p>}
        </div>
      </section>
    </div>
  );
}

export function CandidateWorkspace({
  user,
  page,
  onNavigate,
  onLogout,
  AppComponent,
}) {
  const [profileId, setProfileId] = useState("");
  const [profiles, setProfiles] = useState([]);
  const [loadingProfiles, setLoadingProfiles] = useState(true);
  const [profileError, setProfileError] = useState("");
  const jobDetailMatch = window.location.pathname.match(
    /^\/candidate\/jobs\/([^/]+)$/,
  );
  useEffect(() => {
    api
      .careerProfiles()
      .then((result) => {
        const items = result.profiles || [];
        setProfiles(items);
        setProfileId((current) =>
          items.some((profile) => profile.id === current)
            ? current
            : items[0]?.id || "",
        );
        setProfileError("");
      })
      .catch((caught) => {
        setProfileError(
          caught.message || "Could not load career profiles.",
        );
      })
      .finally(() => setLoadingProfiles(false));
  }, []);
  function updateProfileId(id) {
    setProfileId(id);
    if (!id || profiles.some((profile) => profile.id === id)) return;
    api
      .careerProfiles()
      .then((result) => {
        setProfiles(result.profiles || []);
        setProfileError("");
      })
      .catch((caught) => {
        setProfileError(
          caught.message || "Could not refresh career profiles.",
        );
      });
  }
  let content;
  if (page === "dashboard")
    content = (
      <CandidateDashboard onNavigate={onNavigate} profileId={profileId} />
    );
  else if (page === "profile" || page === "resumes")
    content = (
      <CareerProfileWorkspace
        selectedProfileId={profileId}
        onProfileChange={updateProfileId}
      />
    );
  else if (page === "resume-analysis")
    content = <AppComponent embedded initialTab="Analyzer" profileId={profileId} />;
  else if (page === "jobs")
    content = (
      <AppComponent
        embedded
        initialTab="Discover Jobs"
        profileId={profileId}
        onOpenJob={(job) =>
          onNavigate(
            "job-detail",
            `/candidate/jobs/${encodeURIComponent(job.id)}`,
          )
        }
      />
    );
  else if (page === "job-detail")
    content = (
      <CandidateJobDetail
        jobId={jobDetailMatch?.[1] || ""}
        selectedProfileId={profileId}
        onNavigate={onNavigate}
      />
    );
  else if (page === "saved-jobs")
    content = (
      <AppComponent embedded initialTab="Saved Jobs" profileId={profileId} />
    );
  else if (page === "applications")
    content = <JobSeekerTools onProfileChange={setProfileId} />;
  else if (page === "job-analysis")
    content = (
      <CareerIntelligence profileId={profileId} initialTab="Job Intelligence" />
    );
  else if (page === "career-gap")
    content = (
      <CareerIntelligence profileId={profileId} initialTab="Gap Analysis" />
    );
  else if (page === "roadmap")
    content = <CareerIntelligence profileId={profileId} initialTab="Roadmap" />;
  else if (page === "resume-evolution")
    content = (
      <CareerIntelligence profileId={profileId} initialTab="Resume Evolution" />
    );
  else if (page === "interview-prep")
    content = (
      <CareerIntelligence profileId={profileId} initialTab="Interview" />
    );
  else if (page === "notifications") content = <CandidateNotifications />;
  else if (page === "settings")
    content = <AccountSettings user={user} onLogout={onLogout} />;
  else
    content = (
      <CandidateDashboard onNavigate={onNavigate} profileId={profileId} />
    );
  return (
    <WorkspaceLayout
      user={user}
      role="candidate"
      page={
        page === "job-detail"
          ? "jobs"
          : page === "resumes"
            ? "profile"
            : page
      }
      onNavigate={onNavigate}
      onLogout={onLogout}
      profiles={profiles}
      profileId={profileId}
      loadingProfiles={loadingProfiles}
      profileError={profileError}
      onProfileChange={setProfileId}
    >
      {content}
    </WorkspaceLayout>
  );
}
