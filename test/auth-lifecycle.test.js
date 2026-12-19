import test from "node:test";
import assert from "node:assert/strict";
import { createAuthLifecycle } from "../auth-lifecycle.js";

test("login success invalidates an older session check", () => {
  const lifecycle = createAuthLifecycle();
  const check = lifecycle.beginSessionCheck();
  lifecycle.loginSuccess({ id: "user-1", role: "job_seeker" });
  assert.equal(
    lifecycle.completeSessionCheck(check.generation, null),
    false,
  );
  assert.deepEqual(lifecycle.getState(), {
    status: "authenticated",
    user: { id: "user-1", role: "job_seeker" },
    error: "",
  });
});

test("session checks cannot run simultaneously", () => {
  const lifecycle = createAuthLifecycle();
  assert.ok(lifecycle.beginSessionCheck());
  assert.equal(lifecycle.beginSessionCheck(), null);
});

test("expired session becomes unauthenticated without a connection error", () => {
  const lifecycle = createAuthLifecycle();
  const check = lifecycle.beginSessionCheck();
  assert.equal(
    lifecycle.completeSessionCheck(check.generation, null, {
      status: 401,
      message: "Authentication required",
    }),
    true,
  );
  assert.deepEqual(lifecycle.getState(), {
    status: "unauthenticated",
    user: null,
    error: "",
  });
});
