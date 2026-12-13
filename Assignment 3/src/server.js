import { loadEnvConfig } from "./config/env.js";
import { createCareerResearchService } from "./agents/careerAgent.js";
import { createApp } from "./app.js";

const config = loadEnvConfig();

const analyzeCareerProfile = createCareerResearchService({
  geminiApiKey: config.geminiApiKey,
  tavilyApiKey: config.tavilyApiKey,
  modelName: config.geminiModel,
});

const app = createApp({ analyzeCareerProfile });

app.listen(config.port, () => {
  console.log(`Career research assistant running on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
