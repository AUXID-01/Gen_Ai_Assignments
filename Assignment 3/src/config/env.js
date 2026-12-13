import dotenv from "dotenv";

dotenv.config({ override: true });

export function loadEnvConfig() {
  const geminiApiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const tavilyApiKey = (process.env.TAVILY_API_KEY || "").trim();
  const geminiModel = (process.env.GEMINI_MODEL || "gemini-2.5-flash").trim();
  const port = Number.parseInt(process.env.PORT || "3005", 10);

  if (!geminiApiKey) {
    throw new Error("Missing required environment variable: GEMINI_API_KEY (or GOOGLE_API_KEY).");
  }

  if (!tavilyApiKey) {
    throw new Error("Missing required environment variable: TAVILY_API_KEY.");
  }

  if (Number.isNaN(port) || port <= 0) {
    throw new Error("Invalid PORT environment variable.");
  }

  return Object.freeze({
    geminiApiKey,
    tavilyApiKey,
    geminiModel,
    port,
  });
}
