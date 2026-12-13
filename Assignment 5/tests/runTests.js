import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel } from "langchain";
import { loadEnvConfig } from "../src/config/env.js";
import { createExpenseStore } from "../src/data/expensesData.js";
import {
  addExpenseRecord,
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
} from "../src/services/expenseCalculator.js";
import { createExpenseTools, requestAuthStorage } from "../src/tools/expenseTools.js";
import { createExpenseAssistant } from "../src/agents/expenseAgent.js";
import { createApp } from "../src/app.js";

async function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function postExpensesChat(baseUrl, body) {
  const res = await fetch(`${baseUrl}/expenses/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

function runDeterministicCalculationTests() {
  const store = createExpenseStore();

  const total = calculateTotalExpenses(store);
  assert.equal(total.totalSpent, 13500);

  assert.equal(calculateCategoryExpenses(store, "Food").total, 2200);
  assert.equal(calculateCategoryExpenses(store, "travel").total, 1800);
  assert.equal(calculateCategoryExpenses(store, "shopping").total, 5500);
  assert.equal(calculateCategoryExpenses(store, "entertainment").total, 2200);
  assert.equal(calculateCategoryExpenses(store, "utilities").total, 1800);

  const missing = calculateCategoryExpenses(store, "rent");
  assert.equal(missing.found, false);
  assert.equal(missing.total, 0);

  const breakdown = calculateExpenseBreakdown(store);
  assert.equal(breakdown.highestCategory.category, "shopping");
  assert.equal(breakdown.highestCategory.amount, 5500);

  const budget = calculateBudgetStatus(store);
  assert.equal(budget.monthlyBudget, 20000);
  assert.equal(budget.totalSpent, 13500);
  assert.equal(budget.remainingBudget, 6500);

  const proposed = calculateBudgetStatus(store, 8000);
  assert.equal(proposed.canAffordProposed, false);
  assert.equal(proposed.exceedsBudgetBy, 1500);

  // Bonus authorization check
  const denied = addExpenseRecord(store, { category: "food", amount: 500, authorized: false });
  assert.equal(denied.added, false);
  assert.equal(calculateTotalExpenses(store).totalSpent, 13500);

  const invalidAmount = addExpenseRecord(store, { category: "food", amount: -10, authorized: true });
  assert.equal(invalidAmount.added, false);

  const isolatedStore = createExpenseStore();
  const allowed = addExpenseRecord(isolatedStore, { category: "food", amount: 500, authorized: true });
  assert.equal(allowed.added, true);
  assert.equal(allowed.updatedTotalSpent, 14000);

  console.log("PASS: Deterministic expense calculations and authorization checks passed.");
}

async function runToolSchemaTests() {
  const store = createExpenseStore();
  const tools = createExpenseTools(store);
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  const totalOut = JSON.parse(await byName.get_total_expenses.invoke({}));
  assert.equal(totalOut.totalSpent, 13500);

  const foodOut = JSON.parse(await byName.get_category_expenses.invoke({ category: "food" }));
  assert.equal(foodOut.total, 2200);

  const breakdownOut = JSON.parse(await byName.get_expense_breakdown.invoke({}));
  assert.equal(breakdownOut.highestCategory.category, "shopping");

  const budgetOut = JSON.parse(await byName.get_budget_status.invoke({ proposedAmount: 8000 }));
  assert.equal(budgetOut.exceedsBudgetBy, 1500);

  await assert.rejects(async () => byName.get_category_expenses.invoke({ category: "" }));
  await assert.rejects(async () => byName.get_budget_status.invoke({ proposedAmount: -100 }));
  await assert.rejects(async () => byName.add_expense.invoke({ category: "food", amount: 0 }));

  // Check requestAuthStorage denial when not authorized
  const deniedAdd = JSON.parse(
    await requestAuthStorage.run({ allowExpenseMutation: false }, () =>
      byName.add_expense.invoke({ category: "food", amount: 300 })
    )
  );
  assert.equal(deniedAdd.added, false);

  console.log("PASS: Zod tool schemas and invocations passed.");
}

class ScriptedToolModel extends FakeToolCallingModel {
  constructor(toolCalls, buildFinalReply, indexRef = undefined) {
    super({ toolCalls, indexRef });
    this.buildFinalReply = buildFinalReply;
  }

  bindTools(tools) {
    const bound = new ScriptedToolModel(this.toolCalls, this.buildFinalReply, this.indexRef);
    bound.tools = [...this.tools, ...tools];
    return bound;
  }

  async _generate(messages, options, runManager) {
    const toolMsgs = messages.filter((m) => m._getType?.() === "tool");
    if (toolMsgs.length > 0) {
      const text = this.buildFinalReply(toolMsgs);
      return {
        generations: [{ text, message: new AIMessage(text) }],
        llmOutput: {},
      };
    }
    return super._generate(messages, options, runManager);
  }
}

async function runOfflineMultiToolAgentTests() {
  const store = createExpenseStore();
  const fakeModel = new ScriptedToolModel(
    [
      [
        { name: "get_expense_breakdown", args: {}, id: "c1" },
        { name: "get_budget_status", args: {}, id: "c2" },
      ],
      [],
    ],
    (toolMsgs) => {
      const combined = toolMsgs.map((m) => String(m.content)).join(" ");
      assert.ok(combined.includes("5500"));
      assert.ok(combined.includes("6500"));
      return "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500.";
    }
  );

  const handleExpenseQuery = createExpenseAssistant({
    geminiApiKey: "test-key",
    modelName: "gemini-2.5-flash",
    store,
    llmInstance: fakeModel,
  });

  const app = createApp({ handleExpenseQuery });
  const { server, baseUrl } = await startServer(app);

  try {
    const bad1 = await postExpensesChat(baseUrl, { prompt: "" });
    assert.equal(bad1.status, 400);

    const bad2 = await postExpensesChat(baseUrl, { prompt: "Hi", allowExpenseMutation: "yes" });
    assert.equal(bad2.status, 400);

    const bad3 = await postExpensesChat(baseUrl, "{ malformed");
    assert.equal(bad3.status, 400);

    const ok = await postExpensesChat(baseUrl, {
      prompt: "Where am I spending the most money and how much budget is left?",
    });
    assert.equal(ok.status, 200);
    assert.ok(ok.json.response.includes("5,500"));
    assert.ok(ok.json.response.includes("6,500"));

    // Upstream failure -> 502
    const failingApp = createApp({
      handleExpenseQuery: async () => {
        throw new Error("Simulated upstream failure");
      },
    });
    const { server: failServer, baseUrl: failUrl } = await startServer(failingApp);
    try {
      const failRes = await postExpensesChat(failUrl, { prompt: "Total spent?" });
      assert.equal(failRes.status, 502);
      assert.equal(failRes.json.error.includes("Simulated"), false);
    } finally {
      failServer.close();
    }

    console.log("PASS: Offline multi-tool agent and 502 handling passed.");
  } finally {
    server.close();
  }
}

async function runLiveTests() {
  const config = loadEnvConfig();
  const handleExpenseQuery = createExpenseAssistant({
    geminiApiKey: config.geminiApiKey,
    modelName: config.geminiModel,
  });

  const app = createApp({ handleExpenseQuery });
  const { server, baseUrl } = await startServer(app);

  const prompts = [
    "How much have I spent?",
    "How much did I spend on food?",
    "Which category is highest?",
    "How much budget remains?",
    "Can I spend another INR 8,000?",
    "How can I reduce expenses?",
    "How much did I spend on rent?",
  ];

  try {
    for (const prompt of prompts) {
      const { status, json } = await postExpensesChat(baseUrl, { prompt });
      assert.equal(status, 200);
      console.log(`\nPrompt: ${prompt}\nResponse:`, JSON.stringify(json, null, 2));
    }
  } finally {
    server.close();
  }
}

runDeterministicCalculationTests();
await runToolSchemaTests();
await runOfflineMultiToolAgentTests();
if (process.argv.includes("--live")) {
  await runLiveTests();
}
