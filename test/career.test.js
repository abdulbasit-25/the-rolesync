import test from "node:test";
import assert from "node:assert/strict";
import {
  buildSearchQueries,
  extractCareerProfile,
  extractSkills,
} from "../career.js";

test("extracts explicit and demonstrated skills", () => {
  const profile = extractCareerProfile(`
Skills: Python, React, SQL
Experience:
Built a React dashboard using Python and SQL.
Projects:
Created a FastAPI service.
  `);
  assert.deepEqual(profile.explicitSkills, ["Python", "SQL", "React"]);
  assert.ok(profile.demonstratedSkills.includes("React"));
  assert.ok(profile.demonstratedSkills.includes("FastAPI"));
});

test("builds profile search queries", () => {
  const profile = extractCareerProfile(
    "Junior Python developer with React and FastAPI experience.",
  );
  const queries = buildSearchQueries(profile);
  assert.ok(queries.includes("Junior Python Developer"));
  assert.ok(queries.length > 0);
});

test("extracts known skills without inventing unknown skills", () => {
  assert.deepEqual(extractSkills("Python and React"), ["Python", "React"]);
  assert.deepEqual(extractSkills("Cobol"), []);
});
