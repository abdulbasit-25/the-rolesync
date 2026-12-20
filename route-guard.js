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

export const CANDIDATE_V7_ROUTES = new Set([
  "/candidate/dashboard",
  "/candidate/profile",
  "/candidate/resumes",
  "/candidate/jobs",
  "/candidate/job-analysis",
  "/candidate/saved-jobs",
  "/candidate/applications",
  "/candidate/career-gap",
  "/candidate/roadmap",
  "/candidate/resume-evolution",
  "/candidate/interview-prep",
  "/candidate/notifications",
  "/candidate/settings",
]);

export const RECRUITER_V7_ROUTES = new Set([
  "/recruiter/dashboard",
  "/recruiter/jobs",
  "/recruiter/jobs/new",
  "/recruiter/applicants",
  "/recruiter/interviews",
  "/recruiter/company",
  "/recruiter/analytics",
  "/recruiter/notifications",
  "/recruiter/settings",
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
  if (path === "/dashboard" && role !== "admin") return true;
  if (JOB_SEEKER_FEATURE_ROUTES.has(path) && role !== "job_seeker") {
    return true;
  }
  if (CANDIDATE_V7_ROUTES.has(path) && role !== "job_seeker") return true;
  if (RECRUITER_V7_ROUTES.has(path) && role !== "recruiter") return true;
  if (/^\/recruiter\/jobs\/[^/]+\/edit$/.test(path) && role !== "recruiter") return true;
  if (/^\/recruiter\/jobs\/[^/]+\/applicants$/.test(path) && role !== "recruiter") return true;
  if (/^\/recruiter\/applications\/[^/]+$/.test(path) && role !== "recruiter") return true;
  if (/^\/candidate\/jobs\/[^/]+$/.test(path) && role !== "job_seeker") return true;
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
    "/candidate/dashboard": "candidate-dashboard",
    "/candidate/profile": "candidate-profile",
    "/candidate/resumes": "candidate-resumes",
    "/candidate/jobs": "candidate-jobs",
    "/candidate/job-analysis": "candidate-job-analysis",
    "/candidate/saved-jobs": "candidate-saved-jobs",
    "/candidate/applications": "candidate-applications",
    "/candidate/career-gap": "candidate-career-gap",
    "/candidate/roadmap": "candidate-roadmap",
    "/candidate/resume-evolution": "candidate-resume-evolution",
    "/candidate/interview-prep": "candidate-interview-prep",
    "/candidate/notifications": "candidate-notifications",
    "/candidate/settings": "candidate-settings",
    "/recruiter/dashboard": "recruiter-dashboard",
    "/recruiter/jobs": "recruiter-jobs",
    "/recruiter/jobs/new": "recruiter-jobs-new",
    "/recruiter/applicants": "recruiter-applicants",
    "/recruiter/interviews": "recruiter-interviews",
    "/recruiter/company": "recruiter-company",
    "/recruiter/analytics": "recruiter-analytics",
    "/recruiter/notifications": "recruiter-notifications",
    "/recruiter/settings": "recruiter-settings",
  };
  if (/^\/recruiter\/jobs\/[^/]+\/edit$/.test(path)) return "recruiter-jobs-edit";
  if (/^\/recruiter\/jobs\/[^/]+\/applicants$/.test(path)) return "recruiter-applicants";
  if (/^\/recruiter\/applications\/[^/]+$/.test(path)) return "recruiter-applicant-detail";
  if (/^\/candidate\/jobs\/[^/]+$/.test(path)) return "candidate-job-detail";
  return routes[path] || "dashboard";
}

export function isKnownRoute(path) {
  return (
    JOB_SEEKER_FEATURE_ROUTES.has(path) ||
    CANDIDATE_V7_ROUTES.has(path) ||
    RECRUITER_V7_ROUTES.has(path) ||
    ROLE_ROUTES.has(path) ||
    path === "/" ||
    path === "/login" ||
    path === "/register" ||
    path === "/dashboard" ||
    /^\/recruiter\/jobs\/[^/]+\/edit$/.test(path) ||
    /^\/recruiter\/jobs\/[^/]+\/applicants$/.test(path) ||
    /^\/recruiter\/applications\/[^/]+$/.test(path) ||
    /^\/candidate\/jobs\/[^/]+$/.test(path)
  );
}

export function dashboardForRole(role) {
  if (role === "admin") return "/dashboard";
  if (role === "recruiter") return "/recruiter/dashboard";
  return "/candidate/dashboard";
}
