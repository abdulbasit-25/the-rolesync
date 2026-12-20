import test from "node:test";
import assert from "node:assert/strict";
import {
  dashboardForRole,
  isKnownRoute,
  roleMismatch,
  routeForPath,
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
  assert.equal(routeForPath("/admin"), "admin");
  assert.equal(routeForPath("/career-profiles"), "career-profiles");
  assert.equal(routeForPath("/dashboard"), "dashboard");
  assert.equal(routeForPath("/recruiter/jobs/new"), "recruiter-jobs-new");
  assert.equal(routeForPath("/candidate/resumes"), "candidate-resumes");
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
