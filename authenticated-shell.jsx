import React, { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  FileText,
  Gauge,
  Menu,
  MessagesSquare,
  Route,
  Search,
  Settings,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { api } from "./api";
import { AdminLayout } from "./admin";
import {
  CareerIntelligence,
  DashboardOverview,
} from "./intelligence";
import {
  Account,
  CareerProfileWorkspace,
  JobSeekerTools,
} from "./platform";
import { CandidateWorkspace, RecruiterWorkspace } from "./role-workspaces";
import "./navigation.css";

const CANDIDATE_NAV = [
  ["dashboard", "Dashboard", Gauge],
  ["career-profiles", "Career Profiles", UserRound],
  ["analyzer", "Resume Analyzer", FileText],
  ["discover", "Job Discovery", Search],
  ["job-intelligence", "Job Intelligence", Sparkles],
  ["roadmap", "Career Roadmap", Route],
  ["resume-evolution", "Resume Evolution", FileText],
  ["applications", "Applications", BriefcaseBusiness],
  ["interviews", "Interview Preparation", MessagesSquare],
];

export function AuthenticatedShell({
  user,
  page,
  onNavigate,
  onLogout,
  AppComponent,
}) {
  const [open, setOpen] = useState(false);
  const [profiles, setProfiles] = useState([]);
  const [profileId, setProfileId] = useState("");
  const [loadingProfiles, setLoadingProfiles] = useState(true);

  useEffect(() => {
    if (user.role !== "job_seeker") {
      setLoadingProfiles(false);
      return;
    }
    api.careerProfiles()
      .then((result) => {
        const items = result.profiles || [];
        setProfiles(items);
        setProfileId((current) => current || items[0]?.id || "");
      })
      .finally(() => setLoadingProfiles(false));
  }, [user.role]);

  if (user.role === "admin") {
    return (
      <AdminLayout
        user={user}
        page={page}
        onNavigate={(route, path) =>
          onNavigate(route.startsWith("recruiter-") ? route : `recruiter-${route}`, path)
        }
        onLogout={onLogout}
      />
    );
  }

  if (user.role === "recruiter" && page.startsWith("recruiter-")) {
    return (
      <RecruiterWorkspace
        user={user}
        page={page.replace("recruiter-", "")}
        onNavigate={(route, path) =>
          onNavigate(route.startsWith("recruiter-") ? route : `recruiter-${route}`, path)
        }
        onLogout={onLogout}
      />
    );
  }

  if (user.role === "job_seeker" && page.startsWith("candidate-")) {
    return (
      <CandidateWorkspace
        user={user}
        page={page.replace("candidate-", "")}
        onNavigate={(route, path) => onNavigate(route, path)}
        onLogout={onLogout}
        AppComponent={AppComponent}
      />
    );
  }

  const nav =
    user.role === "job_seeker"
      ? CANDIDATE_NAV
      : user.role === "recruiter"
        ? [
            ["dashboard", "Dashboard", Gauge],
            ["recruiter", "Recruiter Tools", BriefcaseBusiness],
          ]
        : [
            ["dashboard", "Dashboard", Gauge],
            ["admin", "Admin Tools", Settings],
          ];

  const currentTitle =
    nav.find(([route]) => route === page)?.[1] ||
    "RoleSync";

  function navigate(route) {
    setOpen(false);
    onNavigate(route);
  }

  let content;
  if (user.role === "job_seeker") {
    if (page === "dashboard") {
      content = (
        <DashboardOverview
          profileId={profileId}
          onNavigate={navigate}
        />
      );
    } else if (page === "career-profiles") {
      content = (
        <CareerProfileWorkspace
          onProfileChange={(id) => setProfileId(id)}
        />
      );
    } else if (page === "analyzer" || page === "discover") {
      content = (
        <AppComponent
          embedded
          initialTab={page === "analyzer" ? "Analyzer" : "Discover Jobs"}
          onNavigate={(tab) =>
            navigate(tab === "Analyzer" ? "analyzer" : "discover")
          }
        />
      );
    } else if (page === "applications") {
      content = (
        <JobSeekerTools
          onProfileChange={(id) => setProfileId(id)}
        />
      );
    } else if (["job-intelligence", "roadmap", "resume-evolution", "interviews"].includes(page)) {
      const initialTab =
        page === "job-intelligence"
          ? "Job Intelligence"
          : page === "roadmap"
            ? "Roadmap"
            : page === "resume-evolution"
              ? "Resume Evolution"
              : "Interview";
      content = (
        <CareerIntelligence
          profileId={profileId}
          initialTab={initialTab}
        />
      );
    }
  } else {
    content = (
      <Account
        onUser={() => {}}
        onLogout={onLogout}
        initialMode="login"
        initialUser={user}
        skipSessionCheck
      />
    );
  }

  return (
    <div className="authenticated-shell">
      <aside className={open ? "app-sidebar open" : "app-sidebar"}>
        <button className="app-brand" onClick={() => navigate("dashboard")}>
          <span>RS</span>
          RoleSync
        </button>
        <button
          className="sidebar-close"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X />
        </button>
        <nav>
          {nav.map(([route, label, Icon]) => (
            <button
              key={route}
              className={page === route ? "active" : ""}
              onClick={() => navigate(route)}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="sidebar-account">
          <b>{user.name}</b>
          <span>{user.role.replace("_", " ")}</span>
          <button onClick={onLogout}>Logout</button>
        </div>
      </aside>

      <div className="app-workspace">
        <header className="app-header">
          <button
            className="mobile-menu"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu />
          </button>
          <h1>{currentTitle}</h1>
          {user.role === "job_seeker" && (
            <label>
              Active profile
              <select
                value={profileId}
                onChange={(event) => setProfileId(event.target.value)}
                disabled={loadingProfiles}
              >
                <option value="">Select profile</option>
                {profiles.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {profile.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </header>
        <main className="app-content">{content}</main>
      </div>
      {open && (
        <button
          className="sidebar-backdrop"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        />
      )}
    </div>
  );
}
