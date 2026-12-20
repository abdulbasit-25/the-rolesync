import { createModelLoader } from "./model-loader.js";

const loadModel = createModelLoader();

onmessage = async ({ data }) => {
  try {
    const infer = await loadModel();
    postMessage(infer(...data));
  } catch (e) {
    postMessage({
      error: e instanceof Error ? e.message : "Model inference failed.",
    });
  }
};
