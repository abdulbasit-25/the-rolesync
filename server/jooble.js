const JOOBLE_ENDPOINT = "https://pk.jooble.org/api/";
const DEFAULT_TIMEOUT_MS = 8000;
const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000;

export class JoobleError extends Error {
  constructor(message, code, status = 500) {
    super(message);
    this.name = "JoobleError";
    this.code = code;
    this.status = status;
  }
}

function first(value, ...keys) {
  for (const key of keys) {
    if (value?.[key] !== undefined && value?.[key] !== null) return value[key];
  }
  return undefined;
}

function normalizeJob(job) {
  const title = first(job, "title", "job_title", "name");
  const originalUrl = first(job, "link", "url", "apply_url", "application_url");
  const company = first(job, "company", "company_name", "employer");
  const location = first(job, "location", "city", "region");
  const description = first(job, "snippet", "description", "content");
  const postingDate = first(job, "updated", "date", "created", "timestamp");
  const employmentType = first(job, "type", "employment_type", "job_type");
  const salary = first(job, "salary", "salary_range");
  const id =
    first(job, "id", "job_id") ||
    originalUrl ||
    [title, company, location].filter(Boolean).join("|");
  const searchable = [title, location, description].filter(Boolean).join(" ");
  return {
    id: String(id || ""),
    title: title || "Title not specified",
    company: company || "",
    location: location || "",
    postingDate: postingDate || "",
    salary: salary || "",
    employmentType: employmentType || "",
    description: description || "",
    originalUrl: originalUrl || "",
    source: "Jooble",
    remote: /\bremote\b/i.test(searchable),
  };
}

function normalizeResponse(response) {
  const jobs = Array.isArray(response)
    ? response
    : first(response, "jobs", "results", "data") || [];
  if (!Array.isArray(jobs)) throw new JoobleError("Unexpected Jooble response.", "BAD_RESPONSE");
  const seen = new Set();
  return jobs
    .map(normalizeJob)
    .filter((job) => {
      if (!job.id || seen.has(job.id)) return false;
      seen.add(job.id);
      return true;
    });
}

export function createJoobleService({
  apiKey,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  cacheTtlMs = DEFAULT_CACHE_TTL_MS,
}) {
  if (!apiKey) throw new JoobleError("Jooble API key is not configured.", "CONFIG_ERROR", 503);
  if (!fetchImpl) throw new JoobleError("Fetch is unavailable.", "CONFIG_ERROR", 503);
  const cache = new Map();

  async function search({ keywords, location = "" }) {
    if (!keywords?.trim())
      throw new JoobleError("A job search keyword is required.", "VALIDATION", 400);
    const params = {
      keywords: keywords.trim(),
      location: String(location || "").trim(),
    };
    const cacheKey = JSON.stringify(params);
    const cached = cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.jobs;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetchImpl(JOOBLE_ENDPOINT + apiKey, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
        signal: controller.signal,
      });
    } catch (error) {
      if (error.name === "AbortError")
        throw new JoobleError("Jooble request timed out.", "TIMEOUT", 504);
      throw new JoobleError("Could not reach Jooble.", "NETWORK", 502);
    } finally {
      clearTimeout(timer);
    }

    if (response.status === 429) {
      throw new JoobleError(
        "Jooble rate limit reached. Try again later.",
        "RATE_LIMITED",
        429,
      );
    }
    if (!response.ok) {
      throw new JoobleError(
        "Jooble returned an error.",
        "UPSTREAM_ERROR",
        response.status,
      );
    }
    let payload;
    try {
      payload = await response.json();
    } catch {
      throw new JoobleError("Jooble returned invalid JSON.", "BAD_RESPONSE");
    }
    const jobs = normalizeResponse(payload);
    cache.set(cacheKey, { jobs, expiresAt: Date.now() + cacheTtlMs });
    return jobs;
  }

  return { search, normalizeResponse };
}

export async function searchJobs(params, options) {
  return createJoobleService(options).search(params);
}
