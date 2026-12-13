import { ChatGoogle } from "@langchain/google";
import { createAgent } from "langchain";
import { createExpenseStore } from "../data/expensesData.js";
import { createExpenseTools, requestAuthStorage } from "../tools/expenseTools.js";

const SYSTEM_PROMPT = `You are an AI Smart Expense Assistant helping users understand their monthly spending in INR.

Mandatory Rules:
1. Always retrieve verified numbers from your tools before making any financial claim. Never perform mental math or guess totals.
2. Use \`get_total_expenses\` for overall spending, \`get_category_expenses\` for a specific category, \`get_expense_breakdown\` for category comparisons/highest category/saving tips, and \`get_budget_status\` for budget and remaining balance (pass \`proposedAmount\` when the user asks if they can afford an extra purchase).
3. You may invoke multiple tools to answer combined questions.
4. If a category has no recorded expenses (such as rent), state clearly that there are no recorded expenses for that category.
5. Ground budgeting suggestions directly in the observed spending breakdown, distinguishing data facts from advice.
6. Only invoke \`add_expense\` if the user explicitly asks to add an expense; if the tool denies mutation due to missing authorization, clearly explain that explicit authorization is required, and whenever an expense is added, note that in-memory changes reset on server restart.`;

function extractText(msg) {
  if (!msg) return "";
  if (typeof msg.text === "string" && msg.text.trim()) return msg.text.trim();
  if (typeof msg.content === "string") return msg.content.trim();
  if (Array.isArray(msg.content)) {
    return msg.content
      .map((part) => (typeof part === "string" ? part : part?.text || ""))
      .join("\n")
      .trim();
  }
  return "";
}

export function extractFinalResponseText(agentResult) {
  const messages = agentResult?.messages;
  if (!Array.isArray(messages)) return "";

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    const role = typeof msg?._getType === "function" ? msg._getType() : msg?.type || msg?.role;
    if (role !== "ai" && role !== "assistant") continue;
    const text = extractText(msg);
    if (text) return text;
  }
  return "";
}

export function createExpenseAssistant({
  geminiApiKey,
  modelName,
  store = createExpenseStore(),
  llmInstance = null,
}) {
  const model =
    llmInstance ??
    new ChatGoogle({
      model: modelName,
      apiKey: geminiApiKey,
      temperature: 0.1,
    });

  const tools = createExpenseTools(store);

  const agent = createAgent({
    model,
    tools,
    systemPrompt: SYSTEM_PROMPT,
  });

  return async function handleExpenseQuery({ prompt, allowExpenseMutation = false }) {
    const result = await requestAuthStorage.run({ allowExpenseMutation }, async () =>
      agent.invoke({
        messages: [{ role: "user", content: prompt }],
      })
    );

    const text = extractFinalResponseText(result);
    if (!text) {
      throw new Error("Expense assistant produced an empty response.");
    }

    return text;
  };
}
