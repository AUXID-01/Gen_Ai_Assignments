import { loadEnvConfig } from "./config/env.js";
import { createSupportGenerator } from "./services/geminiClient.js";
import { createApp } from "./app.js";

const config = loadEnvConfig();

// Initialize one reusable Gemini client outside request handlers.
const generateSupportReply = createSupportGenerator({
  apiKey: config.geminiApiKey,
  model: config.geminiModel,
});

const app = createApp({ generateSupportReply });

app.listen(config.port, () => {
  console.log(`Support assistant server listening on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
