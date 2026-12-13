import { loadEnvConfig } from "./config/env.js";
import { createShoppingAdvisor } from "./agents/shoppingAgent.js";
import { createApp } from "./app.js";

const config = loadEnvConfig();
const handleShoppingPrompt = createShoppingAdvisor({
  geminiApiKey: config.geminiApiKey,
  tavilyApiKey: config.tavilyApiKey,
  modelName: config.geminiModel,
});

const app = createApp({ handleShoppingPrompt });
app.listen(config.port, () => {
  console.log(`Shopping advisor listening on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
