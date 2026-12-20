import React from "react";
import { AdminLayout } from "./admin";
import { CandidateWorkspace, RecruiterWorkspace } from "./role-workspaces";
import { workspacePageForRoute } from "./route-guard";
import "./navigation.css";

export function AuthenticatedShell({
  user,
  page,
  onNavigate,
  onLogout,
  AppComponent,
}) {
  if (user.role === "admin") {
    return (
      <AdminLayout
        user={user}
        page={page}
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
    );
  }

  if (user.role === "recruiter") {
    return (
      <RecruiterWorkspace
        user={user}
        page={
          workspacePageForRoute(user.role, page)
        }
        onNavigate={onNavigate}
        onLogout={onLogout}
      />
    );
  }

  if (user.role === "job_seeker") {
    return (
      <CandidateWorkspace
        user={user}
        page={workspacePageForRoute(user.role, page)}
        onNavigate={onNavigate}
        onLogout={onLogout}
        AppComponent={AppComponent}
      />
    );
  }

  return (
    <main role="alert">
      No workspace is available for this account role.
    </main>
  );
}
