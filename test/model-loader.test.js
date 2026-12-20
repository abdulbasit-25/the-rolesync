import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createModelLoader } from "../model-loader.js";

function response(payload, ok = true) {
  const bytes =
    payload instanceof ArrayBuffer
      ? payload
      : new TextEncoder().encode(JSON.stringify(payload)).buffer;
  return {
    ok,
    arrayBuffer: async () => bytes,
  };
}

test("concurrent first requests share model loading and expose its version", async () => {
  let releaseFetch;
  const fetchGate = new Promise((resolve) => {
    releaseFetch = resolve;
  });
  const requested = [];
  let predictorCreations = 0;
  const loadModel = createModelLoader({
    fetchAsset: async (path) => {
      requested.push(path);
      await fetchGate;
      return path === "/encoder.bin"
        ? response(new ArrayBuffer(4))
        : response([{ "<OOV>": 1 }, ""]);
    },
    createPredictor: () => {
      predictorCreations++;
      return () => ({ strong: false, confidence: 60, truncated: false });
    },
    fingerprint: async () => "sha256:test-version",
  });

  const first = loadModel();
  const second = loadModel();
  assert.deepEqual(requested.sort(), ["/encoder.bin", "/vocab.json"]);
  releaseFetch();
  const [firstPredictor, secondPredictor] = await Promise.all([first, second]);

  assert.strictEqual(firstPredictor, secondPredictor);
  assert.equal(predictorCreations, 1);
  assert.deepEqual(firstPredictor("résumé", "job"), {
    strong: false,
    confidence: 60,
    truncated: false,
    modelVersion: "sha256:test-version",
  });
});

test("failed asset loading is reported and can be retried", async () => {
  let requestCount = 0;
  const loadModel = createModelLoader({
    fetchAsset: async (path) => {
      requestCount++;
      if (requestCount <= 2) return response(null, false);
      return path === "/encoder.bin"
        ? response(new ArrayBuffer(4))
        : response([{ "<OOV>": 1 }, ""]);
    },
    createPredictor: () => () => ({ strong: true, confidence: 70, truncated: false }),
    fingerprint: async () => "sha256:retry",
  });

  await assert.rejects(loadModel(), /Model download failed/);
  const run = await loadModel();

  assert.equal(requestCount, 4);
  assert.equal(run("resume", "job").modelVersion, "sha256:retry");
});

test("malformed vocabulary is not treated as a loaded model", async () => {
  let requestCount = 0;
  const loadModel = createModelLoader({
    fetchAsset: async (path) => {
      requestCount++;
      return path === "/encoder.bin"
        ? response(new ArrayBuffer(4))
        : { ok: true, arrayBuffer: async () => new TextEncoder().encode("{").buffer };
    },
    createPredictor: () => () => ({}),
    fingerprint: async () => "sha256:invalid",
  });

  await assert.rejects(loadModel(), /Model vocabulary is invalid/);
  assert.equal(requestCount, 2);
});

test("default model version fingerprints both browser assets", async (t) => {
  if (!globalThis.crypto?.subtle) {
    t.skip("Web Crypto is unavailable in this Node runtime");
    return;
  }
  const weights = new Uint8Array([1, 2, 3]).buffer;
  const vocabulary = new TextEncoder().encode(
    JSON.stringify([{ "<OOV>": 1 }, "filters"]),
  );
  const loadModel = createModelLoader({
    fetchAsset: async (path) =>
      path === "/encoder.bin"
        ? response(weights)
        : { ok: true, arrayBuffer: async () => vocabulary.buffer },
    createPredictor: () => () => ({}),
  });
  const run = await loadModel();
  const expected = createHash("sha256")
    .update(Buffer.concat([Buffer.from(weights), Buffer.from(vocabulary)]))
    .digest("hex");

  assert.equal(run("resume", "job").modelVersion, `sha256:${expected}`);
});
