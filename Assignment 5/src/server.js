import { loadEnvConfig } from "./config/env.js";
import { createExpenseAssistant } from "./agents/expenseAgent.js";
import { createApp } from "./app.js";

const config = loadEnvConfig();
const handleExpenseQuery = createExpenseAssistant({
  geminiApiKey: config.geminiApiKey,
  modelName: config.geminiModel,
});

const app = createApp({ handleExpenseQuery });
app.listen(config.port, () => {
  console.log(`Expense assistant listening on http://localhost:${config.port} (model: ${config.geminiModel})`);
});
