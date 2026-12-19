import test from "node:test";
import assert from "node:assert/strict";
import {
  buildJobPayload,
  resetJobForm,
  safeResetForm,
} from "../platform-form.js";

test("job payload normalizes skills and optional fields", () => {
  assert.deepEqual(
    buildJobPayload({
      title: " React Developer ",
      location: " Remote ",
      description: " Build user interfaces.",
      required_skills: "React, TypeScript, ",
      employment_type: "full_time",
      experience_level: "mid",
      salary: "",
      application_url: "",
      status: "published",
    }),
    {
      title: "React Developer",
      location: "Remote",
      description: "Build user interfaces.",
      required_skills: ["React", "TypeScript"],
      employment_type: "full_time",
      experience_level: "mid",
      salary: null,
      application_url: null,
      status: "published",
    },
  );
});

test("reset helper returns a fresh form and null references are safe", () => {
  const reset = resetJobForm();
  assert.equal(reset.title, "");
  assert.equal(reset.status, "published");
  assert.doesNotThrow(() => safeResetForm(null));
});
