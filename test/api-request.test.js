import test from "node:test";
import assert from "node:assert/strict";
import { apiRequest, ApiError } from "../api.js";

test("apiRequest rejects a pending request after its timeout", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (_url, options) =>
    new Promise((_resolve, reject) => {
      options.signal.addEventListener(
        "abort",
        () => reject(Object.assign(new Error("aborted"), { name: "AbortError" })),
        { once: true },
      );
    });
  try {
    await assert.rejects(
      apiRequest("/slow", { timeoutMs: 10 }),
      (error) =>
        error instanceof ApiError &&
        error.status === 408 &&
        error.message.includes("timed out"),
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("apiRequest preserves HTTP status for authentication handling", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ detail: "Authentication required" }),
  });
  try {
    await assert.rejects(
      apiRequest("/api/users/me"),
      (error) =>
        error instanceof ApiError &&
        error.status === 401 &&
        error.message === "Authentication required",
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});
