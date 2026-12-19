import test from "node:test";
import assert from "node:assert/strict";
import { createJoobleService, JoobleError } from "../server/jooble.js";

function response(status, payload) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => payload,
  };
}

test("normalizes Jooble results and removes duplicates", async () => {
  const service = createJoobleService({
    apiKey: "test-key",
    fetchImpl: async () =>
      response(200, {
        jobs: [
          {
            id: "1",
            title: "React Developer",
            company: "Acme",
            location: "Remote",
            link: "https://example.test/job",
            snippet: "React and TypeScript",
          },
          {
            id: "1",
            title: "Duplicate",
          },
        ],
      }),
  });
  const jobs = await service.search({
    keywords: "React",
    location: "Remote",
  });
  assert.equal(jobs.length, 1);
  assert.equal(jobs[0].source, "Jooble");
  assert.equal(jobs[0].remote, true);
});

test("returns a rate-limit error without exposing credentials", async () => {
  const service = createJoobleService({
    apiKey: "test-key",
    fetchImpl: async () => response(429, {}),
  });
  await assert.rejects(
    service.search({ keywords: "Python" }),
    (error) =>
      error instanceof JoobleError &&
      error.code === "RATE_LIMITED" &&
      !error.message.includes("test-key"),
  );
});
