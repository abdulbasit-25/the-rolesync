export const JOB_SEEKER_FEATURE_ROUTES = new Set([
  "/career-profiles",
  "/analyzer",
  "/discover",
  "/job-intelligence",
  "/roadmap",
  "/resume-evolution",
  "/applications",
  "/interviews",
]);

export const ROLE_ROUTES = new Set([
  "/recruiter",
  "/admin",
  "/admin/users",
  "/admin/recruiters",
  "/admin/jobs",
  "/admin/applications",
  "/admin/analytics",
  "/admin/audit-logs",
  "/admin/settings",
]);

export function roleMismatch(path, role) {
  if (JOB_SEEKER_FEATURE_ROUTES.has(path) && role !== "job_seeker") {
    return true;
  }
  if (path === "/recruiter" && role !== "recruiter") return true;
  if (path === "/admin" && role !== "admin") return true;
  if (path.startsWith("/admin/") && role !== "admin") return true;
  return false;
}

export function routeForPath(path) {
  const routes = {
    "/career-profiles": "career-profiles",
    "/analyzer": "analyzer",
    "/discover": "discover",
    "/job-intelligence": "job-intelligence",
    "/roadmap": "roadmap",
    "/resume-evolution": "resume-evolution",
    "/applications": "applications",
    "/interviews": "interviews",
    "/recruiter": "recruiter",
    "/admin": "admin",
    "/admin/users": "users",
    "/admin/recruiters": "recruiters",
    "/admin/jobs": "jobs",
    "/admin/applications": "applications",
    "/admin/analytics": "analytics",
    "/admin/audit-logs": "audit",
    "/admin/settings": "settings",
  };
  return routes[path] || "dashboard";
}
