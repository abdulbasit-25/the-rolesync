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

export const ROLE_ROUTES = new Set(["/recruiter", "/admin"]);

export function roleMismatch(path, role) {
  if (JOB_SEEKER_FEATURE_ROUTES.has(path) && role !== "job_seeker") {
    return true;
  }
  if (path === "/recruiter" && role !== "recruiter") return true;
  if (path === "/admin" && role !== "admin") return true;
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
  };
  return routes[path] || "dashboard";
}
