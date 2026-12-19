import test from "node:test";
import assert from "node:assert/strict";
import {
  createSavedJobsStore,
  SAVED_JOB_STATUSES,
} from "../saved-jobs.js";

function memoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.get(key) || null;
    },
    setItem(key, value) {
      values.set(key, value);
    },
  };
}

test("saves, updates, and removes jobs", () => {
  const store = createSavedJobsStore(memoryStorage());
  const job = { id: "job-1", title: "Developer" };
  store.save(job);
  assert.equal(store.load()[0].status, "Saved");
  store.setStatus("job-1", "Applied");
  assert.equal(store.load()[0].status, "Applied");
  store.unsave("job-1");
  assert.deepEqual(store.load(), []);
});

test("rejects unsupported application status", () => {
  const store = createSavedJobsStore(memoryStorage());
  store.save({ id: "job-1", title: "Developer" });
  assert.throws(
    () => store.setStatus("job-1", "Unknown"),
    /Unsupported application status/,
  );
  assert.ok(SAVED_JOB_STATUSES.includes("Offer"));
});
