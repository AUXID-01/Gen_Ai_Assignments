import dotenv from "dotenv";

dotenv.config({ override: true });

export function loadEnvConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const model = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const port = Number.parseInt(process.env.PORT || "3003", 10);

  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY (or GOOGLE_API_KEY) environment variable.");
  }

  if (Number.isNaN(port) || port <= 0) {
    throw new Error("Invalid PORT environment variable.");
  }

  return Object.freeze({ apiKey, model, port });
}
