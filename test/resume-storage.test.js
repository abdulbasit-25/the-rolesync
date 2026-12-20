import test from "node:test";
import assert from "node:assert/strict";
import {
  RESUME_STORAGE_DISCLOSURE,
  saveResumeWithConsent,
} from "../resume-storage.js";

test("declining resume storage consent does not send anything to the server", async () => {
  let saveCalls = 0;
  const saved = await saveResumeWithConsent(
    (disclosure) => {
      assert.match(disclosure, /extracted text/i);
      assert.match(disclosure, /stored in this career profile's resume history/i);
      return false;
    },
    async () => {
      saveCalls += 1;
    },
  );

  assert.equal(saved, false);
  assert.equal(saveCalls, 0);
});

test("affirmative consent completes the existing resume-save operation", async () => {
  let saveCalls = 0;
  const saved = await saveResumeWithConsent(
    (disclosure) => {
      assert.equal(disclosure, RESUME_STORAGE_DISCLOSURE);
      return true;
    },
    async () => {
      await Promise.resolve();
      saveCalls += 1;
    },
  );

  assert.equal(saved, true);
  assert.equal(saveCalls, 1);
});
