import { extractSkills } from "./career.js";

export const DEFAULT_WEIGHTS = {
  technicalSkills: 35,
  experienceCompatibility: 25,
  semanticSimilarity: 20,
  educationCompatibility: 10,
  projectsAndExperience: 10,
};

function normalized(value) {
  return value.toLowerCase().replace(/[^a-z0-9+#./\s-]/g, " ");
}

function tokens(text) {
  const stop = new Set([
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "by",
    "for",
    "from",
    "in",
    "is",
    "of",
    "on",
    "or",
    "that",
    "the",
    "to",
    "with",
  ]);
  return new Set(
    normalized(text)
      .split(/\s+/)
      .filter((word) => word.length > 2 && !stop.has(word)),
  );
}

function overlapScore(a, b) {
  if (!a.size || !b.size) return 50;
  let count = 0;
  for (const item of a) if (b.has(item)) count++;
  return Math.round((count / Math.max(a.size, b.size)) * 100);
}

function extractYears(text) {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(?:\+)?\s*(?:years?|yrs?)\b/i);
  return match ? Number(match[1]) : null;
}

function experienceCompatibility(profile, jobText) {
  const required = extractYears(jobText);
  const candidate = profile.experienceYears;
  const lower = jobText.toLowerCase();
  if (/intern(ship)?/.test(lower)) {
    return /intern|student|entry|junior/.test(profile.experienceLevel.toLowerCase())
      ? 100
      : 70;
  }
  if (required !== null) {
    if (candidate === null) return 50;
    return Math.min(100, Math.round((candidate / required) * 100));
  }
  if (/entry[- ]level|junior/.test(lower)) {
    return /entry|junior|intern|student/.test(profile.experienceLevel.toLowerCase())
      ? 100
      : 80;
  }
  return 75;
}

function educationCompatibility(profile, jobText) {
  const degree = jobText.match(
    /\b(bachelor(?:'s)?|master(?:'s)?|bsc|msc|mba|phd|doctorate)\b/i,
  );
  if (!degree) return 100;
  const candidate = (profile.education || []).join(" ").toLowerCase();
  return candidate.includes(degree[1].toLowerCase()) ? 100 : 50;
}

function inferCategory(text) {
  const lower = text.toLowerCase();
  if (/frontend|front-end|react|ui developer/.test(lower)) return "Frontend";
  if (/backend|back-end|server|api/.test(lower)) return "Backend";
  if (/full[- ]stack/.test(lower)) return "Full Stack";
  if (/data scientist|machine learning|ai engineer/.test(lower))
    return "AI / Data";
  if (/devops|site reliability|cloud/.test(lower)) return "DevOps / Cloud";
  if (/mobile|android|ios/.test(lower)) return "Mobile";
  if (/qa|test|quality assurance/.test(lower)) return "QA / Testing";
  if (/product manager|project manager/.test(lower)) return "Product / Project";
  return "General";
}

function jobText(job) {
  return [
    job.title,
    job.description,
    job.snippet,
    job.location,
    job.category,
  ]
    .filter(Boolean)
    .join("\n");
}

function buildExplanation(matched, missing, experience, profile) {
  const why = matched.length
    ? "Overlaps with your résumé: " + matched.slice(0, 5).join(", ") + "."
    : "The listing did not expose recognizable skill overlap.";
  const concern =
    experience < 70
      ? " Experience requirements may be above your listed experience."
      : "";
  return why + concern;
}

function buildImprovement(missing) {
  if (!missing.length)
    return "Highlight a concrete project that demonstrates the listed requirements.";
  return (
    "Build a small project or add a concrete example using " +
    missing.slice(0, 3).join(", ") +
    "."
  );
}

export function rankJobs(jobs, profile, weights = DEFAULT_WEIGHTS) {
  const candidateSkills = new Set(profile.technicalSkills || []);
  const demonstrated = new Set(profile.demonstratedSkills || []);
  const resumeText = profile.rawText || "";
  const resumeTokens = tokens(resumeText);
  const seen = new Set();

  return jobs
    .filter((job) => {
      const key =
        job.id ||
        [job.title, job.company, job.location, job.originalUrl]
          .filter(Boolean)
          .join("|");
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .map((job) => {
      const text = jobText(job);
      const jobSkills = extractSkills(text);
      const matched = jobSkills.filter((skill) => candidateSkills.has(skill));
      const missing = jobSkills.filter((skill) => !candidateSkills.has(skill));
      const technical = jobSkills.length
        ? Math.round((matched.length / jobSkills.length) * 100)
        : 50;
      const experience = experienceCompatibility(profile, text);
      const semantic = overlapScore(resumeTokens, tokens(text));
      const education = educationCompatibility(profile, text);
      const project = jobSkills.length
        ? Math.round(
            (jobSkills.filter((skill) => demonstrated.has(skill)).length /
              jobSkills.length) *
              100,
          )
        : 50;
      const score = Math.round(
        (technical * weights.technicalSkills +
          experience * weights.experienceCompatibility +
          semantic * weights.semanticSimilarity +
          education * weights.educationCompatibility +
          project * weights.projectsAndExperience) /
          100,
      );
      const concerns = [];
      if (missing.length)
        concerns.push("Missing listed skill: " + missing.slice(0, 3).join(", "));
      if (experience < 70)
        concerns.push("Listed experience requirements may not be met.");

      return {
        ...job,
        compatibility: score,
        matchedSkills: matched,
        missingSkills: missing,
        experienceCompatibility: experience,
        educationCompatibility: education,
        scoreComponents: {
          technicalSkills: technical,
          experienceCompatibility: experience,
          semanticSimilarity: semantic,
          educationCompatibility: education,
          projectsAndExperience: project,
        },
        whyRecommended: buildExplanation(matched, missing, experience, profile),
        improvement: buildImprovement(missing),
        eligibilityConcerns: concerns,
        category: inferCategory(text),
      };
    })
    .sort((a, b) => b.compatibility - a.compatibility);
}

export function filterJobs(jobs, filter) {
  const lower = filter.toLowerCase();
  if (lower === "all jobs") return jobs;
  if (lower === "strong matches") return jobs.filter((job) => job.compatibility >= 75);
  if (lower === "good matches")
    return jobs.filter((job) => job.compatibility >= 50 && job.compatibility < 75);
  if (lower === "entry level")
    return jobs.filter((job) =>
      /entry[- ]level|junior|graduate/i.test(jobText(job)),
    );
  if (lower === "internships")
    return jobs.filter((job) => /intern(ship)?/i.test(jobText(job)));
  if (lower === "remote")
    return jobs.filter((job) => job.remote === true);
  return jobs;
}

export function sortJobs(jobs, sort) {
  const copy = [...jobs];
  if (sort === "Most Recent") {
    return copy.sort(
      (a, b) =>
        (Date.parse(b.postingDate) || 0) - (Date.parse(a.postingDate) || 0),
    );
  }
  if (sort === "Job Title") {
    return copy.sort((a, b) => (a.title || "").localeCompare(b.title || ""));
  }
  return copy.sort((a, b) => b.compatibility - a.compatibility);
}
