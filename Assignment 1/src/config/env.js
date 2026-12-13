import dotenv from "dotenv";

dotenv.config({ override: true });

export function loadEnvConfig() {
  const geminiApiKey = process.env.GEMINI_API_KEY?.trim();
  const geminiModel = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const parsedPort = Number(process.env.PORT || 3001);

  if (!geminiApiKey) {
    throw new Error("Missing required environment variable: GEMINI_API_KEY");
  }

  if (!Number.isInteger(parsedPort) || parsedPort <= 0) {
    throw new Error("Invalid PORT environment variable");
  }

  return Object.freeze({
    port: parsedPort,
    geminiApiKey,
    geminiModel,
  });
}
