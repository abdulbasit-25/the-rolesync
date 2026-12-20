import test from "node:test";
import assert from "node:assert/strict";
import {
  dashboardForRole,
  isKnownRoute,
  roleMismatch,
  routeForPath,
  workspacePageForRoute,
  workspacePathForRoute,
} from "../route-guard.js";

test("admin dashboard is reserved for administrators", () => {
  assert.equal(roleMismatch("/dashboard", "admin"), false);
  assert.equal(roleMismatch("/dashboard", "recruiter"), true);
  assert.equal(roleMismatch("/dashboard", "job_seeker"), true);
});

test("job-seeker feature routes reject admin and recruiter", () => {
  assert.equal(roleMismatch("/career-profiles", "admin"), true);
  assert.equal(roleMismatch("/analyzer", "recruiter"), true);
  assert.equal(roleMismatch("/analyzer", "job_seeker"), false);
});

test("role-specific routes enforce exact roles", () => {
  assert.equal(roleMismatch("/admin", "admin"), false);
  assert.equal(roleMismatch("/admin", "recruiter"), true);
  assert.equal(roleMismatch("/recruiter", "recruiter"), false);
  assert.equal(roleMismatch("/recruiter", "job_seeker"), true);
  assert.equal(roleMismatch("/admin/users", "admin"), false);
  assert.equal(roleMismatch("/admin/users", "job_seeker"), true);
});

test("V7 role workspaces use dedicated routes", () => {
  assert.equal(roleMismatch("/recruiter/dashboard", "recruiter"), false);
  assert.equal(roleMismatch("/recruiter/dashboard", "job_seeker"), true);
  assert.equal(roleMismatch("/candidate/dashboard", "job_seeker"), false);
  assert.equal(roleMismatch("/candidate/dashboard", "recruiter"), true);
  assert.equal(dashboardForRole("admin"), "/dashboard");
  assert.equal(dashboardForRole("recruiter"), "/recruiter/dashboard");
  assert.equal(dashboardForRole("job_seeker"), "/candidate/dashboard");
});

test("route names map to application pages", () => {
  assert.equal(routeForPath("/admin"), "overview");
  assert.equal(routeForPath("/career-profiles"), "career-profiles");
  assert.equal(routeForPath("/dashboard"), "dashboard");
  assert.equal(routeForPath("/recruiter/jobs/new"), "recruiter-jobs-new");
  assert.equal(routeForPath("/candidate/resumes"), "candidate-resumes");
});

test("workspace navigation resolves every role menu route to its own workspace", () => {
  const expectedPaths = {
    job_seeker: {
      dashboard: "/candidate/dashboard",
      profile: "/candidate/profile",
      "resume-analysis": "/analyzer",
      jobs: "/candidate/jobs",
      "saved-jobs": "/candidate/saved-jobs",
      applications: "/candidate/applications",
      "job-analysis": "/candidate/job-analysis",
      "career-gap": "/candidate/career-gap",
      roadmap: "/candidate/roadmap",
      "resume-evolution": "/candidate/resume-evolution",
      "interview-prep": "/candidate/interview-prep",
      notifications: "/candidate/notifications",
      settings: "/candidate/settings",
    },
    recruiter: {
      dashboard: "/recruiter/dashboard",
      jobs: "/recruiter/jobs",
      "jobs-new": "/recruiter/jobs/new",
      applicants: "/recruiter/applicants",
      interviews: "/recruiter/interviews",
      company: "/recruiter/company",
      analytics: "/recruiter/analytics",
      notifications: "/recruiter/notifications",
      settings: "/recruiter/settings",
    },
    admin: {
      overview: "/dashboard",
      users: "/admin/users",
      recruiters: "/admin/recruiters",
      jobs: "/admin/jobs",
      applications: "/admin/applications",
      analytics: "/admin/analytics",
      audit: "/admin/audit-logs",
      settings: "/admin/settings",
    },
  };

  for (const [role, routes] of Object.entries(expectedPaths)) {
    for (const [route, path] of Object.entries(routes)) {
      assert.equal(workspacePathForRoute(role, route), path);
    }
  }
  assert.throws(
    () => workspacePathForRoute("job_seeker", "unknown"),
    /Unknown job_seeker workspace route/,
  );
});

test("legacy candidate routes keep their destination in the unified workspace", () => {
  assert.equal(workspacePageForRoute("job_seeker", "career-profiles"), "profile");
  assert.equal(workspacePageForRoute("job_seeker", "analyzer"), "resume-analysis");
  assert.equal(workspacePageForRoute("job_seeker", "discover"), "jobs");
  assert.equal(workspacePageForRoute("job_seeker", "job-intelligence"), "job-analysis");
  assert.equal(workspacePageForRoute("job_seeker", "interviews"), "interview-prep");
  assert.equal(workspacePageForRoute("job_seeker", "candidate-roadmap"), "roadmap");
  assert.equal(workspacePageForRoute("recruiter", "recruiter"), "dashboard");
  assert.equal(workspacePageForRoute("admin", "admin"), "overview");
});

test("V7 detail routes resolve to dedicated pages", () => {
  assert.equal(
    routeForPath("/candidate/jobs/job-123"),
    "candidate-job-detail",
  );
  assert.equal(
    routeForPath("/recruiter/applications/application-123"),
    "recruiter-applicant-detail",
  );
  assert.equal(isKnownRoute("/candidate/jobs/job-123"), true);
  assert.equal(isKnownRoute("/recruiter/applications/application-123"), true);
  assert.equal(roleMismatch("/candidate/jobs/job-123", "recruiter"), true);
  assert.equal(
    roleMismatch("/recruiter/applications/application-123", "job_seeker"),
    true,
  );
});
