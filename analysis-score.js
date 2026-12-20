import { extractCareerProfile } from "./career.js";
import { rankJobs } from "./ranking.js";

export function calculateCompatibilityScore(resumeText, jobTitle, jobDescription) {
  const [rankedJob] = rankJobs(
    [
      {
        id: "resume-analysis",
        title: jobTitle,
        description: jobDescription,
      },
    ],
    extractCareerProfile(resumeText),
  );
  if (!rankedJob) throw new Error("Could not calculate compatibility score.");
  return rankedJob.compatibility;
}

export function analysisScoreLabel(analysis) {
  if (!analysis) return "No score saved";
  const result = analysis.result || {};
  const hasLegacyModelResult =
    !analysis.scoreType &&
    typeof result.strong === "boolean" &&
    Number.isFinite(result.confidence);
  const modelConfidence = Number.isFinite(analysis.modelConfidence)
    ? analysis.modelConfidence
    : hasLegacyModelResult
      ? result.confidence
      : null;
  const compatibilityScore =
    ["compatibility", "both"].includes(analysis.scoreType) &&
    Number.isFinite(analysis.compatibilityScore)
      ? analysis.compatibilityScore
      : null;
  const labels = [];
  if (compatibilityScore !== null) {
    labels.push(`Compatibility ${compatibilityScore}%`);
  }
  if (modelConfidence !== null) {
    labels.push(`Model confidence ${modelConfidence}%`);
  }
  if (labels.length) return labels.join(" · ");

  const historicalScore = Number.isFinite(analysis.historicalScore)
    ? analysis.historicalScore
    : !analysis.scoreType &&
        !hasLegacyModelResult &&
        Number.isFinite(analysis.compatibilityScore)
      ? analysis.compatibilityScore
      : null;
  if (historicalScore !== null) {
    return `Historical score ${historicalScore} (type unknown)`;
  }
  return "No score saved";
}
