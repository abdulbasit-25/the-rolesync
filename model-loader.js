import { predictor } from "./model.js";

async function fingerprintAssets(weights, vocabulary) {
  if (!globalThis.crypto?.subtle)
    throw Error("Secure model fingerprinting is unavailable.");
  const bytes = new Uint8Array(weights.byteLength + vocabulary.byteLength);
  bytes.set(new Uint8Array(weights), 0);
  bytes.set(new Uint8Array(vocabulary), weights.byteLength);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return `sha256:${Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("")}`;
}

export function createModelLoader({
  fetchAsset = (...args) => fetch(...args),
  createPredictor = predictor,
  fingerprint = fingerprintAssets,
} = {}) {
  let loading;

  return () => {
    if (!loading) {
      loading = (async () => {
        const [modelResponse, vocabularyResponse] = await Promise.all([
          fetchAsset("/encoder.bin"),
          fetchAsset("/vocab.json"),
        ]);
        if (!modelResponse.ok || !vocabularyResponse.ok)
          throw Error("Model download failed. Check your connection and retry.");

        const [weights, vocabularyBytes] = await Promise.all([
          modelResponse.arrayBuffer(),
          vocabularyResponse.arrayBuffer(),
        ]);
        let vocabulary;
        try {
          vocabulary = JSON.parse(new TextDecoder().decode(vocabularyBytes));
        } catch {
          throw Error("Model vocabulary is invalid.");
        }

        const modelVersion = await fingerprint(weights, vocabularyBytes);
        const runPrediction = createPredictor(weights, vocabulary);
        return (cv, jd) => ({
          ...runPrediction(cv, jd),
          modelVersion,
        });
      })().catch((error) => {
        loading = undefined;
        throw error;
      });
    }
    return loading;
  };
}
