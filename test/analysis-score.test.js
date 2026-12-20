import test from "node:test";
import assert from "node:assert/strict";
import {
  analysisScoreLabel,
  calculateCompatibilityScore,
} from "../analysis-score.js";

test("weighted compatibility scoring distinguishes strong and weak profiles", () => {
  const jobTitle = "Python Backend Engineer";
  const jobDescription =
    "Required: Python and FastAPI, 3 years of experience, and a bachelor's degree.";
  const strongScore = calculateCompatibilityScore(
    "Skills:\nPython, FastAPI\nExperience:\n3 years building Python APIs with FastAPI\nEducation:\nBachelor's degree in Computer Science\nProjects:\nBuilt a Python FastAPI service",
    jobTitle,
    jobDescription,
  );
  const weakScore = calculateCompatibilityScore(
    "Skills:\nJava, React\nExperience:\n1 year building user interfaces\nEducation:\nAssociate degree\nProjects:\nBuilt a React portfolio",
    jobTitle,
    jobDescription,
  );

  assert.ok(strongScore >= 75);
  assert.ok(weakScore < 75);
  assert.ok(strongScore > weakScore);
});

test("weak and strong legacy model results are labeled as confidence", () => {
  assert.equal(
    analysisScoreLabel({
      compatibilityScore: 82,
      result: { strong: true, confidence: 82 },
    }),
    "Model confidence 82%",
  );
  assert.equal(
    analysisScoreLabel({
      compatibilityScore: 61,
      result: { strong: false, confidence: 61 },
    }),
    "Model confidence 61%",
  );
});

test("new compatibility and model scores remain distinct", () => {
  assert.equal(
    analysisScoreLabel({
      compatibilityScore: 76,
      modelConfidence: 91,
      scoreType: "both",
    }),
    "Compatibility 76% · Model confidence 91%",
  );
  assert.equal(
    analysisScoreLabel({
      compatibilityScore: 76,
      scoreType: "compatibility",
    }),
    "Compatibility 76%",
  );
});

test("unknown historical scores are kept without assigning them a percent type", () => {
  assert.equal(
    analysisScoreLabel({
      compatibilityScore: null,
      historicalScore: 76,
      scoreType: "legacy_unknown",
    }),
    "Historical score 76 (type unknown)",
  );
  assert.equal(
    analysisScoreLabel({ compatibilityScore: 76 }),
    "Historical score 76 (type unknown)",
  );
});
