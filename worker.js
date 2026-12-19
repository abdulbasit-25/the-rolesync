import { predictor } from "./model.js";
let infer;
onmessage = async ({ data }) => {
  try {
    if (!infer) {
      const [m, v] = await Promise.all([
        fetch("/encoder.bin"),
        fetch("/vocab.json"),
      ]);
      if (!m.ok || !v.ok)
        throw Error("Model download failed. Check your connection and retry.");
      infer = predictor(await m.arrayBuffer(), await v.json());
    }
    postMessage(infer(...data));
  } catch (e) {
    postMessage({ error: e.message });
  }
};
