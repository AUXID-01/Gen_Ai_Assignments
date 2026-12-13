import { loadEnvConfig } from "./config/env.js";
import { createHelpdeskService } from "./agents/helpdeskAgent.js";
import { createApp } from "./app.js";

const config = loadEnvConfig();
const answerHelpdeskPrompt = createHelpdeskService({
  geminiApiKey: config.geminiApiKey,
  modelName: config.geminiModel,
});

const app = createApp({ answerHelpdeskPrompt });
app.listen(config.port, () => {
  console.log(`University helpdesk server listening on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
