import { loadEnvConfig } from "./config/env.js";
import { createInterviewEvaluator } from "./services/evaluatorService.js";
import { createApp } from "./app.js";

const config = loadEnvConfig();

// Initialize ChatGoogle once outside request handlers.
const evaluateCandidateAnswer = createInterviewEvaluator({
  apiKey: config.apiKey,
  model: config.model,
});

const app = createApp({ evaluateCandidateAnswer });

app.listen(config.port, () => {
  console.log(`Interview evaluator listening on http://localhost:${config.port} (model: ${config.model})`);
});
