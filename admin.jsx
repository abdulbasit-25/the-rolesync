import React, { useEffect, useState } from "react";
import {
  Activity,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  FileText,
  Gauge,
  LogOut,
  Menu,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { api } from "./api";
import { formatLabel } from "./format-label";
import "./admin.css";

const ADMIN_NAV = [
  ["Overview", [["overview", "Overview", Gauge, "/dashboard"]]],
  [
    "People",
    [
      ["users", "User management", Users, "/admin/users"],
      ["recruiters", "Recruiter management", ShieldCheck, "/admin/recruiters"],
    ],
  ],
  [
    "Hiring",
    [
      ["jobs", "Job management", BriefcaseBusiness, "/admin/jobs"],
      ["applications", "Applications", FileText, "/admin/applications"],
    ],
  ],
  [
    "Operations",
    [
      ["analytics", "Reports and analytics", Activity, "/admin/analytics"],
      ["audit", "Audit logs", FileText, "/admin/audit-logs"],
      ["settings", "System settings", Settings, "/admin/settings"],
    ],
  ],
];

function ErrorState({ error, retry }) {
  return error ? (
    <div className="admin-error" role="alert">
      <span>{error}</span>
      {retry && <button onClick={retry}>Retry</button>}
    </div>
  ) : null;
}

function LoadingState({ label = "Loading…" }) {
  return <div className="admin-skeleton" aria-label={label} />;
}

function Pagination({ pagination, onPage }) {
  if (!pagination) return null;
  return (
    <div className="admin-pagination">
      <button
        disabled={pagination.page <= 1}
        onClick={() => onPage(pagination.page - 1)}
      >
        <ChevronLeft /> Previous
      </button>
      <span>Page {pagination.page} of {pagination.pages}</span>
      <button
        disabled={pagination.page >= pagination.pages}
        onClick={() => onPage(pagination.page + 1)}
      >
        Next <ChevronRight />
      </button>
    </div>
  );
}

export function AdminOverview() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      setOverview(await api.adminOverview());
    } catch (caught) {
      setError(caught.message || "Could not load the admin overview.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (loading) return <LoadingState label="Loading admin overview" />;
  if (error) return <ErrorState error={error} retry={load} />;
  if (!overview) return <p>No overview data is available.</p>;

  const totals = overview.totals || {};
  return (
    <div className="admin-overview">
      <section className="admin-page-head">
        <div>
          <span>Platform overview</span>
          <h1>Admin dashboard</h1>
          <p>Real-time information from the RoleSync database.</p>
        </div>
      </section>
      <section className="admin-stat-grid">
        {[
          ["Total users", totals.users],
          ["Job seekers", totals.jobSeekers],
          ["Recruiters", totals.recruiters],
          ["Published jobs", totals.publishedJobs],
          ["Applications", totals.applications],
          ["Active accounts", totals.activeAccounts],
          ["Suspended accounts", totals.suspendedAccounts],
        ].map(([label, value]) => (
          <div className="admin-stat" key={label}>
            <span>{label}</span>
            <b>{value ?? 0}</b>
          </div>
        ))}
      </section>
      <section className="admin-grid">
        <div className="admin-panel">
          <h2>Recently registered users</h2>
          {overview.recentUsers?.length ? overview.recentUsers.map((item) => (
            <div className="admin-list-row" key={item.id}>
              <div><b>{item.name}</b><span>{item.email}</span></div>
              <span>{formatLabel(item.role)}</span>
            </div>
          )) : <p>No registered users yet.</p>}
        </div>
        <div className="admin-panel">
          <h2>Recent job postings</h2>
          {overview.recentJobs?.length ? overview.recentJobs.map((item) => (
            <div className="admin-list-row" key={item.id}>
              <div><b>{item.title}</b><span>{item.company || item.location}</span></div>
              <span>{formatLabel(item.status)}</span>
            </div>
          )) : <p>No job postings yet.</p>}
        </div>
        <div className="admin-panel">
          <h2>Application status</h2>
          {Object.keys(overview.applicationStatusDistribution || {}).length ? (
            Object.entries(overview.applicationStatusDistribution).map(([status, count]) => (
              <div className="admin-list-row" key={status}>
                <b>{formatLabel(status)}</b><span>{count}</span>
              </div>
            ))
          ) : <p>No applications yet.</p>}
        </div>
        <div className="admin-panel">
          <h2>Recent activity</h2>
          {overview.recentActivity?.length ? overview.recentActivity.map((item) => (
            <div className="admin-list-row" key={item.id}>
              <div><b>{formatLabel(item.action)}</b><span>{formatLabel(item.targetType)} · {item.targetId}</span></div>
              <span>{new Date(item.createdAt).toLocaleString()}</span>
            </div>
          )) : <p>No audit activity yet.</p>}
        </div>
        <div className="admin-panel">
          <h2>Platform health</h2>
          <p>Backend: {overview.platformHealth?.backend || "unavailable"}</p>
          <p>Database: {overview.platformHealth?.database || "unavailable"}</p>
        </div>
      </section>
    </div>
  );
}

function UserManagement() {
  const [data, setData] = useState({ users: [], pagination: null });
  const [params, setParams] = useState({
    page: 1,
    limit: 25,
    search: "",
    role: "",
    status: "",
    sort: "newest",
  });
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function load(next = params) {
    setLoading(true);
    setError("");
    try {
      setData(await api.adminUsersPage(next));
    } catch (caught) {
      setError(caught.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function openDetail(userId) {
    try {
      setDetail(await api.adminUserDetail(userId));
    } catch (caught) {
      setError(caught.message || "Could not load account details.");
    }
  }

  async function setStatus(userId, status) {
    try {
      await api.adminSetUserStatus(userId, status);
      await load();
    } catch (caught) {
      setError(caught.message || "Could not update account status.");
    }
  }

  async function deleteUser(userId, name) {
    if (!window.confirm(`Delete ${name}? This is a safe soft deletion.`)) return;
    try {
      await api.adminDeleteUser(userId);
      setDetail(null);
      await load();
    } catch (caught) {
      setError(caught.message || "Could not delete this account.");
    }
  }

  return (
    <section className="admin-workspace">
      <div className="admin-toolbar">
        <input
          placeholder="Search name or email"
          value={params.search}
          onChange={(event) => setParams({ ...params, search: event.target.value })}
        />
        <select value={params.role} onChange={(event) => setParams({ ...params, role: event.target.value })}>
          <option value="">All roles</option>
          <option value="job_seeker">Job seeker</option>
          <option value="recruiter">Recruiter</option>
          <option value="admin">Admin</option>
        </select>
        <select value={params.status} onChange={(event) => setParams({ ...params, status: event.target.value })}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="deleted">Deleted</option>
        </select>
        <select value={params.sort} onChange={(event) => setParams({ ...params, sort: event.target.value })}>
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
        </select>
        <button className="admin-primary" onClick={() => load({ ...params, page: 1 })}>Apply</button>
      </div>
      <ErrorState error={error} retry={() => load()} />
      {loading ? <LoadingState label="Loading users" /> : (
        <div className="admin-table">
          {data.users.length ? data.users.map((item) => (
            <div className="admin-table-row" key={item.id}>
              <button onClick={() => openDetail(item.id)}>
                <b>{item.name}</b><span>{item.email}</span>
              </button>
              <span>{formatLabel(item.role)}</span>
              <span>{formatLabel(item.accountStatus || "active")}</span>
              <select
                value={item.accountStatus || "active"}
                onChange={(event) => setStatus(item.id, event.target.value)}
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
              <button onClick={() => deleteUser(item.id, item.name)}>Delete</button>
            </div>
          )) : <p>No users match these filters.</p>}
        </div>
      )}
      <Pagination pagination={data.pagination} onPage={(page) => {
        const next = { ...params, page };
        setParams(next);
        load(next);
      }} />
      {detail && (
        <aside className="admin-detail">
          <button aria-label="Close details" onClick={() => setDetail(null)}><X /></button>
          <h2>{detail.name}</h2>
          <p>{detail.email}</p>
          <p>Role: {detail.role}</p>
          <p>Status: {detail.accountStatus}</p>
          <p>Registered: {new Date(detail.createdAt).toLocaleString()}</p>
          <h3>Platform activity</h3>
          {Object.entries(detail.activity || {}).map(([key, value]) => (
            <p key={key}>{key}: {value}</p>
          ))}
        </aside>
      )}
    </section>
  );
}

function RecruiterManagement() {
  const [data, setData] = useState({ recruiters: [], pagination: null });
  const [params, setParams] = useState({ page: 1, limit: 25, search: "", status: "" });
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");

  async function load(next = params) {
    try {
      setData(await api.adminRecruiters(next));
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not load recruiters.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function openDetail(id) {
    try {
      setDetail(await api.adminRecruiterDetail(id));
    } catch (caught) {
      setError(caught.message || "Could not load recruiter details.");
    }
  }

  return (
    <section className="admin-workspace">
      <div className="admin-toolbar">
        <input placeholder="Search recruiter" value={params.search} onChange={(event) => setParams({ ...params, search: event.target.value })} />
        <select value={params.status} onChange={(event) => setParams({ ...params, status: event.target.value })}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button className="admin-primary" onClick={() => load({ ...params, page: 1 })}>Apply</button>
      </div>
      <ErrorState error={error} retry={() => load()} />
      <div className="admin-table">
        {data.recruiters.length ? data.recruiters.map((item) => (
          <div className="admin-table-row" key={item.id}>
            <button onClick={() => openDetail(item.id)}><b>{item.name}</b><span>{item.email}</span></button>
            <span>{item.profile?.companyName || "No company profile"}</span>
            <span>{item.jobCount} jobs</span>
            <span>{item.applicationCount} applications</span>
          </div>
        )) : <p>No recruiters match these filters.</p>}
      </div>
      <Pagination pagination={data.pagination} onPage={(page) => {
        const next = { ...params, page };
        setParams(next);
        load(next);
      }} />
      {detail && (
        <aside className="admin-detail">
          <button aria-label="Close details" onClick={() => setDetail(null)}><X /></button>
          <h2>{detail.name}</h2>
          <p>{detail.email}</p>
          <p>Company: {detail.profile?.companyName || "Not provided"}</p>
          <p>Application count: {detail.applicationCount}</p>
          <h3>Jobs</h3>
          {detail.jobs?.length ? detail.jobs.map((job) => <p key={job.id}>{job.title} · {formatLabel(job.status)}</p>) : <p>No jobs.</p>}
        </aside>
      )}
    </section>
  );
}

function JobManagement() {
  const [data, setData] = useState({ jobs: [], pagination: null });
  const [params, setParams] = useState({ page: 1, limit: 25, search: "", status: "" });
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");

  async function load(next = params) {
    try {
      setData(await api.adminJobsPage(next));
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not load jobs.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function openDetail(id) {
    try {
      setDetail(await api.adminJobDetail(id));
    } catch (caught) {
      setError(caught.message || "Could not load job details.");
    }
  }

  async function moderate(id, status) {
    try {
      await api.adminModerateJob(id, status);
      await load();
    } catch (caught) {
      setError(caught.message || "Could not update job status.");
    }
  }

  async function remove(id, title) {
    if (!window.confirm(`Delete ${title}? Application history will be preserved.`)) return;
    try {
      await api.adminDeleteJob(id);
      setDetail(null);
      await load();
    } catch (caught) {
      setError(caught.message || "Could not delete this job.");
    }
  }

  return (
    <section className="admin-workspace">
      <div className="admin-toolbar">
        <input placeholder="Search title or company" value={params.search} onChange={(event) => setParams({ ...params, search: event.target.value })} />
        <select value={params.status} onChange={(event) => setParams({ ...params, status: event.target.value })}>
          <option value="">All statuses</option>
          <option value="published">Published</option>
          <option value="paused">Paused</option>
          <option value="closed">Closed</option>
          <option value="rejected">Rejected</option>
          <option value="deleted">Deleted</option>
        </select>
        <button className="admin-primary" onClick={() => load({ ...params, page: 1 })}>Apply</button>
      </div>
      <ErrorState error={error} retry={() => load()} />
      <div className="admin-table">
        {data.jobs.length ? data.jobs.map((item) => (
          <div className="admin-table-row" key={item.id}>
            <button onClick={() => openDetail(item.id)}><b>{item.title}</b><span>{item.company || item.location}</span></button>
            <span>{formatLabel(item.status)}</span>
            <select value={item.status} onChange={(event) => moderate(item.id, event.target.value)}>
              {["published", "paused", "closed", "rejected"].map((status) => <option key={status}>{status}</option>)}
            </select>
            <button onClick={() => remove(item.id, item.title)}>Delete</button>
          </div>
        )) : <p>No jobs match these filters.</p>}
      </div>
      <Pagination pagination={data.pagination} onPage={(page) => {
        const next = { ...params, page };
        setParams(next);
        load(next);
      }} />
      {detail && (
        <aside className="admin-detail">
          <button aria-label="Close details" onClick={() => setDetail(null)}><X /></button>
          <h2>{detail.title}</h2>
          <p>{detail.company || detail.location}</p>
          <p>Status: {detail.status}</p>
          <p>Applications: {detail.applicationCount}</p>
          <p>{detail.description}</p>
        </aside>
      )}
    </section>
  );
}

function ApplicationManagement() {
  const [data, setData] = useState({ applications: [], pagination: null });
  const [params, setParams] = useState({ page: 1, limit: 25, search: "", status: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load(next = params) {
    setLoading(true);
    try {
      setData(await api.adminApplicationsPage(next));
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not load applications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="admin-workspace">
      <div className="admin-toolbar">
        <input placeholder="Search applicant or job" value={params.search} onChange={(event) => setParams({ ...params, search: event.target.value })} />
        <select value={params.status} onChange={(event) => setParams({ ...params, status: event.target.value })}>
          <option value="">All statuses</option>
          {["applied", "under_review", "shortlisted", "interview", "rejected", "accepted", "withdrawn"].map((status) => <option key={status}>{status}</option>)}
        </select>
        <button className="admin-primary" onClick={() => load({ ...params, page: 1 })}>Apply</button>
      </div>
      <ErrorState error={error} retry={() => load()} />
      <div className="admin-table">
        {data.applications.length ? data.applications.map((item) => (
          <div className="admin-table-row" key={item.id}>
            <div><b>{item.applicant?.name || "Unknown applicant"}</b><span>{item.job?.title || "Unknown job"}</span></div>
            <span>{formatLabel(item.status)}</span>
            <span>{item.recruiter?.name || "No recruiter"}</span>
            <span>{new Date(item.appliedAt).toLocaleDateString()}</span>
          </div>
        )) : error ? null : loading ? (
          <p>Loading applications...</p>
        ) : (
          <p>No applications match these filters.</p>
        )}
      </div>
      <Pagination pagination={data.pagination} onPage={(page) => {
        const next = { ...params, page };
        setParams(next);
        load(next);
      }} />
    </section>
  );
}

function Analytics() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      setData(await api.adminAnalytics());
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not load analytics.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (error) return <ErrorState error={error} retry={load} />;
  if (!data) return <LoadingState label="Loading analytics" />;
  return (
    <div className="admin-analytics">
      {[
        ["User role distribution", data.userRoles],
        ["Application status distribution", data.applicationStatuses],
        ["Recruiter activity", data.recruiterActivity],
      ].map(([title, values]) => (
        <section className="admin-panel" key={title}>
          <h2>{title}</h2>
          {Object.entries(values || {}).map(([label, value]) => (
            <div className="admin-bar" key={label}>
              <span>{label}</span><b>{value}</b>
            </div>
          ))}
          {!Object.keys(values || {}).length && <p>No data available.</p>}
        </section>
      ))}
      <section className="admin-panel">
        <h2>Registration trend</h2>
        {Object.entries(data.registrationTrend || {}).map(([date, value]) => <p key={date}>{date}: {value}</p>)}
        {!Object.keys(data.registrationTrend || {}).length && <p>No registration history.</p>}
      </section>
      <section className="admin-panel">
        <h2>Job posting trend</h2>
        {Object.entries(data.jobPostingTrend || {}).map(([date, value]) => <p key={date}>{date}: {value}</p>)}
        {!Object.keys(data.jobPostingTrend || {}).length && <p>No posting history.</p>}
      </section>
      <section className="admin-panel">
        <h2>Application trend</h2>
        {Object.entries(data.applicationTrend || {}).map(([date, value]) => <p key={date}>{date}: {value}</p>)}
        {!Object.keys(data.applicationTrend || {}).length && <p>No application history.</p>}
      </section>
    </div>
  );
}

function AuditLogs() {
  const [data, setData] = useState({ logs: [], pagination: null });
  const [page, setPage] = useState(1);
  const [error, setError] = useState("");

  async function load(next = page) {
    try {
      setData(await api.adminAuditLogs({ page: next, limit: 25 }));
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not load audit logs.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <section className="admin-workspace">
      <ErrorState error={error} retry={() => load()} />
      <div className="admin-table">
        {data.logs.length ? data.logs.map((item) => (
          <div className="admin-table-row" key={item.id}>
            <div><b>{formatLabel(item.action)}</b><span>{formatLabel(item.targetType)} · {item.targetId}</span></div>
            <span>{new Date(item.createdAt).toLocaleString()}</span>
          </div>
        )) : <p>No audit records yet.</p>}
      </div>
      <Pagination pagination={data.pagination} onPage={(next) => {
        setPage(next);
        load(next);
      }} />
    </section>
  );
}

function SystemSettings() {
  const [settings, setSettings] = useState({
    maintenanceMode: false,
    allowRegistration: true,
    allowJobPosting: true,
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    try {
      setSettings(await api.adminSettings());
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not load settings.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function save(event) {
    event.preventDefault();
    try {
      await api.adminUpdateSettings({
        maintenance_mode: settings.maintenanceMode,
        allow_registration: settings.allowRegistration,
        allow_job_posting: settings.allowJobPosting,
      });
      setMessage("Settings saved.");
      setError("");
    } catch (caught) {
      setError(caught.message || "Could not save settings.");
    }
  }

  return (
    <form className="admin-settings" onSubmit={save}>
      <ErrorState error={error} retry={load} />
      {message && <p className="admin-success" role="status">{message}</p>}
      {[
        ["maintenanceMode", "Maintenance mode"],
        ["allowRegistration", "Allow registration"],
        ["allowJobPosting", "Allow job posting"],
      ].map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={settings[key]}
            onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })}
          />
          {label}
        </label>
      ))}
      <button className="admin-primary">Save settings</button>
    </form>
  );
}

function AdminWorkspace({ page }) {
  if (page === "users") return <UserManagement />;
  if (page === "recruiters") return <RecruiterManagement />;
  if (page === "jobs") return <JobManagement />;
  if (page === "applications") return <ApplicationManagement />;
  if (page === "analytics") return <Analytics />;
  if (page === "audit") return <AuditLogs />;
  if (page === "settings") return <SystemSettings />;
  return <UserManagement />;
}

export function AdminLayout({ user, page, onNavigate, onLogout }) {
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const active = page === "dashboard" || page === "overview" ? "overview" : page;
  const title =
    ADMIN_NAV.flatMap(([, items]) => items).find(([route]) => route === active)?.[1] ||
    "Admin workspace";

  function navigate(route, path) {
    setOpen(false);
    onNavigate(route, path);
  }

  return (
    <div className={`admin-layout ${collapsed ? "collapsed" : ""}`}>
      <aside className={open ? "admin-sidebar open" : "admin-sidebar"}>
        <div className="admin-brand"><span>RS</span><b>RoleSync Admin</b></div>
        <button
          className="admin-collapse"
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          aria-expanded={!collapsed}
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
          onClick={() => setCollapsed((value) => !value)}
        >
          {collapsed ? <ChevronRight /> : <ChevronLeft />}
        </button>
        <button
          className="admin-sidebar-close"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        <nav aria-label="Admin workspace">
          {ADMIN_NAV.map(([section, items]) => (
            <section className="admin-nav-group" key={section}>
              <span className="admin-nav-label">{section}</span>
              {items.map(([route, label, Icon, path]) => (
                <button
                  key={route}
                  className={active === route ? "active" : ""}
                  aria-current={active === route ? "page" : undefined}
                  title={label}
                  onClick={() => navigate(route, path)}
                >
                  <Icon aria-hidden="true" />
                  <span>{label}</span>
                </button>
              ))}
            </section>
          ))}
        </nav>
        <div className="admin-account">
          <b>{user.name}</b>
          <span>{user.email}</span>
          <button aria-label="Log out" title="Log out" onClick={onLogout}>
            <LogOut aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </aside>
      <div className="admin-workspace-shell">
        <header className="admin-header">
          <button
            className="admin-mobile-menu"
            aria-label="Open navigation"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <div>
            <span>Platform Administrator / {title}</span>
            <h1>{title}</h1>
          </div>
        </header>
        <main>
          {active === "overview" ? <AdminOverview /> : <AdminWorkspace page={page} />}
        </main>
      </div>
      {open && <button className="admin-backdrop" onClick={() => setOpen(false)} />}
    </div>
  );
}
