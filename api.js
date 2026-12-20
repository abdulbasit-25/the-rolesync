const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || "").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function formatApiError(payload) {
  if (Array.isArray(payload.detail)) {
    return payload.detail
      .map((item) => item.msg || item.message)
      .filter(Boolean)
      .join("; ");
  }
  return payload.detail || payload.error || "Request failed.";
}

export async function apiRequest(path, options = {}) {
  const {
    timeoutMs = 8000,
    signal,
    ...fetchOptions
  } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener("abort", abortFromCaller, { once: true });
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      credentials: "include",
      signal: controller.signal,
      headers: {
        ...(fetchOptions.body ? { "Content-Type": "application/json" } : {}),
        ...fetchOptions.headers,
      },
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError("The request timed out. Please try again.", 408);
    }
    if (error instanceof TypeError) {
      throw new ApiError("Unable to reach the API server.", 0);
    }
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abortFromCaller);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(formatApiError(payload), response.status);
  }
  return payload;
}

export const api = {
  register: (data) =>
    apiRequest("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
      timeoutMs: 10000,
    }),
  login: (data) =>
    apiRequest("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
      timeoutMs: 10000,
    }),
  logout: () =>
    apiRequest("/api/auth/logout", { method: "POST", timeoutMs: 8000 }),
  me: () => apiRequest("/api/users/me", { timeoutMs: 8000 }),
  profile: (data) =>
    apiRequest("/api/users/me/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  careerProfiles: (includeArchived = false) =>
    apiRequest(`/api/career-profiles?include_archived=${includeArchived}`),
  createCareerProfile: (data) =>
    apiRequest("/api/career-profiles", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateCareerProfile: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  archiveCareerProfile: (profileId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}`, {
      method: "DELETE",
    }),
  resumeVersions: (profileId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/resume-versions`),
  createResumeVersion: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/resume-versions`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  activateResumeVersion: (profileId, versionId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/resume-versions/${encodeURIComponent(versionId)}/activate`, {
      method: "POST",
    }),
  deleteResumeVersion: (profileId, versionId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/resume-versions/${encodeURIComponent(versionId)}`, {
      method: "DELETE",
    }),
  analyses: (profileId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/analyses`),
  createAnalysis: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/analyses`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteAnalysis: (profileId, analysisId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/analyses/${encodeURIComponent(analysisId)}`, {
      method: "DELETE",
    }),
  savedJobsForProfile: (profileId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/saved-jobs`),
  saveJobForProfile: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/saved-jobs`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateSavedJobStatus: (profileId, jobId, status) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/saved-jobs/${encodeURIComponent(jobId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  unsaveJobForProfile: (profileId, jobId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/saved-jobs/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    }),
  recordExternalApplication: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/external-applications`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  careerGapAnalysis: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/gap-analysis`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  roadmaps: (profileId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/roadmaps`),
  createRoadmap: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/roadmaps`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateMilestone: (profileId, roadmapId, milestoneId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/roadmaps/${encodeURIComponent(roadmapId)}/milestones/${encodeURIComponent(milestoneId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  compareResumeVersions: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/resume-comparison`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  jobIntelligence: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/job-intelligence`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  applicationAnalytics: (profileId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/application-analytics`),
  createInterview: (profileId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/interviews`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  interview: (profileId, sessionId) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/interviews/${encodeURIComponent(sessionId)}`),
  submitInterviewAnswer: (profileId, sessionId, data) =>
    apiRequest(`/api/career-profiles/${encodeURIComponent(profileId)}/interviews/${encodeURIComponent(sessionId)}/answers`, {
      method: "POST",
      body: JSON.stringify(data),
    }),
  createJob: (data) =>
    apiRequest("/api/jobs", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateJob: (jobId, data) =>
    apiRequest(`/api/jobs/${encodeURIComponent(jobId)}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  updateJobStatus: (jobId, status) =>
    apiRequest(`/api/jobs/${encodeURIComponent(jobId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
  closeJob: (jobId) =>
    apiRequest(`/api/jobs/${encodeURIComponent(jobId)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: "closed" }),
    }),
  deleteJob: (jobId) =>
    apiRequest(`/api/jobs/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    }),
  recruiterProfile: () => apiRequest("/api/recruiters/me"),
  recruiterJobs: () => apiRequest("/api/recruiters/me/jobs"),
  recruiterApplicants: () => apiRequest("/api/recruiter/applicants"),
  recruiterApplicationDetail: (applicationId) =>
    apiRequest(`/api/recruiter/applications/${encodeURIComponent(applicationId)}`),
  recruiterOverview: () => apiRequest("/api/recruiter/overview"),
  recruiterUpdateApplication: (applicationId, status, notes = "") =>
    apiRequest(`/api/recruiter/applications/${encodeURIComponent(applicationId)}`, {
      method: "PUT",
      body: JSON.stringify({ status, notes }),
    }),
  recruiterInterviews: () => apiRequest("/api/recruiter/interviews"),
  createRecruiterInterview: (data) =>
    apiRequest("/api/recruiter/interviews", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateRecruiterInterview: (interviewId, data) =>
    apiRequest(`/api/recruiter/interviews/${encodeURIComponent(interviewId)}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),
  recruiterCompany: () => apiRequest("/api/recruiter/company"),
  updateRecruiterCompany: (data) =>
    apiRequest("/api/recruiter/company", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  recruiterAnalytics: () => apiRequest("/api/recruiter/analytics"),
  recruiterNotifications: () => apiRequest("/api/recruiter/notifications"),
  recruiterMarkNotificationsRead: () =>
    apiRequest("/api/recruiter/notifications/read", { method: "POST" }),
  candidateOverview: (profileId) =>
    apiRequest(
      profileId
        ? `/api/candidate/overview?profile_id=${encodeURIComponent(profileId)}`
        : "/api/candidate/overview",
    ),
  candidateNotifications: () => apiRequest("/api/candidate/notifications"),
  candidateMarkNotificationsRead: () =>
    apiRequest("/api/candidate/notifications/read", { method: "POST" }),
  recruiterPublishedJobs: () =>
    apiRequest("/api/jobs?source=recruiter&limit=100"),
  discoverJobs: (keywords = "", location = "") =>
    apiRequest(
      `/api/jobs?keywords=${encodeURIComponent(keywords)}&location=${encodeURIComponent(location)}`,
    ),
  applyForJob: (
    jobId,
    recruiterId,
    coverLetter,
    profileId = "",
    compatibilityScore,
  ) => {
    const query = new URLSearchParams({
      job_id: jobId,
      recruiter_id: recruiterId,
      cover_letter: coverLetter,
      profile_id: profileId,
    });
    if (compatibilityScore !== undefined) {
      query.set("compatibility_score", String(compatibilityScore));
    }
    return apiRequest(`/api/applications?${query}`, { method: "POST" });
  },
  jobDetail: (jobId) =>
    apiRequest(`/api/jobs/${encodeURIComponent(jobId)}`),
  seekerApplications: () => apiRequest("/api/applications"),
  updateApplication: (applicationId, status, notes = "") =>
    apiRequest(`/api/applications/${encodeURIComponent(applicationId)}`, {
      method: "PUT",
      body: JSON.stringify({ status, notes }),
    }),
  reviewApplication: (applicationId, statusValue, notes = "") =>
    apiRequest(`/api/recruiters/me/applications/${encodeURIComponent(applicationId)}?status_value=${encodeURIComponent(statusValue)}&notes=${encodeURIComponent(notes)}`, {
      method: "PUT",
    }),
  adminDashboard: () => apiRequest("/api/admin/dashboard"),
  adminOverview: () => apiRequest("/api/admin/overview"),
  adminUsers: () => apiRequest("/api/admin/users"),
  adminUsersPage: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, value);
    });
    return apiRequest(`/api/admin/users?${query.toString()}`);
  },
  adminUserDetail: (userId) =>
    apiRequest(`/api/admin/users/${encodeURIComponent(userId)}`),
  adminDeleteUser: (userId) =>
    apiRequest(`/api/admin/users/${encodeURIComponent(userId)}`, {
      method: "DELETE",
    }),
  adminRecruiters: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, value);
    });
    return apiRequest(`/api/admin/recruiters?${query.toString()}`);
  },
  adminRecruiterDetail: (recruiterId) =>
    apiRequest(`/api/admin/recruiters/${encodeURIComponent(recruiterId)}`),
  adminJobs: () => apiRequest("/api/admin/jobs"),
  adminJobsPage: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, value);
    });
    return apiRequest(`/api/admin/jobs?${query.toString()}`);
  },
  adminApplications: () => apiRequest("/api/admin/applications"),
  adminApplicationsPage: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, value);
    });
    return apiRequest(`/api/admin/applications?${query.toString()}`);
  },
  adminJobDetail: (jobId) =>
    apiRequest(`/api/admin/jobs/${encodeURIComponent(jobId)}`),
  adminDeleteJob: (jobId) =>
    apiRequest(`/api/admin/jobs/${encodeURIComponent(jobId)}`, {
      method: "DELETE",
    }),
  adminAnalytics: () => apiRequest("/api/admin/analytics"),
  adminAuditLogs: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== "") query.set(key, value);
    });
    return apiRequest(`/api/admin/audit-logs?${query.toString()}`);
  },
  adminSettings: () => apiRequest("/api/admin/settings"),
  adminUpdateSettings: (data) =>
    apiRequest("/api/admin/settings", {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  adminSetUserStatus: (userId, accountStatus) =>
    apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/status?account_status=${encodeURIComponent(accountStatus)}`, {
      method: "POST",
    }),
  adminModerateJob: (jobId, status) =>
    apiRequest(`/api/admin/jobs/${encodeURIComponent(jobId)}/moderate?status_value=${encodeURIComponent(status)}`, {
      method: "POST",
    }),
  searchJobs: (keywords, location = "") =>
    apiRequest(`/api/jobs/search?keywords=${encodeURIComponent(keywords)}&location=${encodeURIComponent(location)}`, {
      method: "POST",
    }),
};
