import { defineConfig, loadEnv } from "vite";
import { searchJobs } from "./server/jooble.js";

function localJobApi(env) {
  return {
    name: "local-job-api",
    configureServer(server) {
      server.middlewares.use("/api/jobs", async (req, res, next) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: "Method not allowed." }));
          return;
        }
        let body = "";
        req.on("data", (chunk) => {
          body += chunk;
        });
        req.on("end", async () => {
          try {
            const params = JSON.parse(body || "{}");
            const jobs = await searchJobs(params, {
              apiKey: env.JOOBLE_API_KEY || process.env.JOOBLE_API_KEY,
            });
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify({ jobs }));
          } catch (error) {
            res.statusCode = error.status || 500;
            res.setHeader("Content-Type", "application/json");
            res.end(
              JSON.stringify({
                error: error.message || "Job search failed.",
                code: error.code || "UNKNOWN",
              }),
            );
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return { plugins: [localJobApi(env)] };
});
