import { searchJobs } from "../server/jooble.js";

function readBody(req) {
  if (typeof req.body === "string") return JSON.parse(req.body);
  return req.body || {};
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  try {
    const body = readBody(req);
    const jobs = await searchJobs(
      {
        keywords: body.keywords,
        location: body.location,
      },
      { apiKey: process.env.JOOBLE_API_KEY },
    );
    return res.status(200).json({ jobs });
  } catch (error) {
    const status = error.status || 500;
    return res.status(status).json({
      error: error.message || "Job search failed.",
      code: error.code || "UNKNOWN",
    });
  }
}
