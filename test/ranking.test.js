import test from "node:test";
import assert from "node:assert/strict";
import { extractCareerProfile } from "../career.js";
import { filterJobs, rankJobs } from "../ranking.js";

test("ranks jobs using profile overlap and requirements", () => {
  const profile = extractCareerProfile(
    "Junior Python developer with 2 years of experience using Python and React.",
  );
  const jobs = rankJobs(
    [
      {
        id: "1",
        title: "Junior Python Developer",
        description: "Required Python and React. 2 years of experience.",
      },
      {
        id: "2",
        title: "Senior Java Developer",
        description: "Required Java and Kubernetes. 5 years of experience.",
      },
    ],
    profile,
  );
  assert.equal(jobs[0].id, "1");
  assert.ok(jobs[0].compatibility > jobs[1].compatibility);
  assert.ok(jobs[0].matchedSkills.includes("Python"));
  assert.ok(jobs[1].missingSkills.includes("Java"));
});

test("filters strong, entry-level, and remote jobs", () => {
  const jobs = [
    { id: "1", compatibility: 80, title: "Junior Developer", remote: true },
    { id: "2", compatibility: 60, title: "Senior Developer", remote: false },
  ];
  assert.deepEqual(filterJobs(jobs, "Strong Matches").map((job) => job.id), ["1"]);
  assert.deepEqual(filterJobs(jobs, "Entry Level").map((job) => job.id), ["1"]);
  assert.deepEqual(filterJobs(jobs, "Remote").map((job) => job.id), ["1"]);
});
