import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { predictor, tokenizeText } from "../model.js";

const [words, filters] = JSON.parse(
  await readFile(new URL("../public/vocab.json", import.meta.url), "utf8"),
);
const trainingVocabulary = JSON.parse(
  await readFile(new URL("../vocabulary.json", import.meta.url), "utf8"),
);

test("runtime vocabulary and filter characters match training metadata", () => {
  const trainingFilters = Object.keys(trainingVocabulary.filters).map((code) =>
    String.fromCharCode(Number(code)),
  );
  assert.deepEqual(words, trainingVocabulary.vocab);
  assert.deepEqual([...new Set(filters)].sort(), [...new Set(trainingFilters)].sort());
  assert.equal(words["<OOV>"], 1);
});

test("tokenization follows training cleanup for technical punctuation", () => {
  const result = tokenizeText(
    "## React.js, C++, C#; JavaScript/JS, Node.js.",
    words,
    filters,
  );

  assert.deepEqual(result.tokens, [
    "react",
    "js",
    "c",
    "c",
    "javascript",
    "js",
    "node",
    "js",
  ]);
});

test("unknown tokens use the OOV row and long inputs report truncation", () => {
  const unknown = tokenizeText("unlikelytokenqzxv", words, filters);
  assert.deepEqual(unknown.ids, [1]);

  const long = tokenizeText("python ".repeat(221), words, filters);
  assert.equal(long.tokenCount, 221);
  assert.equal(long.ids.length, 220);
  assert.equal(long.truncated, true);
});

test("empty or non-text inputs are rejected explicitly", () => {
  assert.throws(
    () => tokenizeText("### ---", words, filters),
    /Enter English text/,
  );
  assert.throws(() => tokenizeText(null, words, filters), /inputs must be text/);
});

test("two-class output uses logits to calculate top-class confidence", () => {
  const weights = new Float32Array(4_012_866);
  const outputBiasOffset = 4_012_864;
  weights[outputBiasOffset] = -0.1;
  weights[outputBiasOffset + 1] = 0.1;
  const run = predictor(weights.buffer, [{ "<OOV>": 1 }, ""]);

  assert.deepEqual(run("unknown résumé", "unknown job"), {
    strong: true,
    confidence: 55,
    truncated: false,
  });
});

test("published weights preserve the current inference sample output", async () => {
  const weightsBuffer = await readFile(
    new URL("../public/encoder.bin", import.meta.url),
  );
  assert.equal(weightsBuffer.byteLength, 16_051_464);
  const run = predictor(
    weightsBuffer.buffer.slice(
      weightsBuffer.byteOffset,
      weightsBuffer.byteOffset + weightsBuffer.byteLength,
    ),
    [words, filters],
  );

  assert.deepEqual(
    run(
      "Python backend developer with FastAPI, Docker, PostgreSQL and REST API experience.",
      "Python developer with FastAPI, Docker, Kubernetes, AWS, REST APIs and CI/CD.",
    ),
    { strong: false, confidence: 98.4, truncated: false },
  );
});

test("incomplete and non-finite model weights fail loading", () => {
  assert.throws(
    () => predictor(new ArrayBuffer(4), [{ "<OOV>": 1 }, ""]),
    /model dimensions/,
  );

  const weights = new Float32Array(4_012_866);
  weights[0] = Number.NaN;
  assert.throws(
    () => predictor(weights.buffer, [{ "<OOV>": 1 }, ""]),
    /invalid weights/,
  );
});
