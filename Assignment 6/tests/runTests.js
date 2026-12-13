import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel, tool } from "langchain";
import { z } from "zod";
import { loadEnvConfig } from "../src/config/env.js";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  parseRamGB,
  searchProduct,
} from "../src/services/catalogService.js";
import { createStoreTools } from "../src/tools/storeTools.js";
import { createShoppingAdvisor } from "../src/agents/shoppingAgent.js";
import { createApp } from "../src/app.js";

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

async function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function postChat(baseUrl, body) {
  const res = await fetch(`${baseUrl}/shopping/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

function runCatalogBusinessRuleTests() {
  assert.equal(parseRamGB("16GB"), 16);
  assert.equal(parseRamGB(undefined), null);

  const macbook = searchProduct("macbook air");
  assert.equal(macbook.found, true);
  assert.equal(macbook.product.price, 90000);

  const missing = searchProduct("Alienware");
  assert.equal(missing.found, false);

  const dellStock = checkStock("Dell Inspiron");
  assert.equal(dellStock.found, true);
  assert.equal(dellStock.stock, 0);
  assert.equal(dellStock.inStock, false);

  const under60k = filterProducts({ category: "laptop", maxPrice: 60000 });
  assert.equal(under60k.count, 3);
  assert.deepEqual(
    under60k.products.map((p) => p.name),
    ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]
  );

  const under60k16gb = filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 });
  assert.equal(under60k16gb.count, 2);
  assert.equal(under60k16gb.products.find((p) => p.name === "ASUS Vivobook").inStock, true);
  assert.equal(under60k16gb.products.find((p) => p.name === "Dell Inspiron").inStock, false);

  // Accessories without RAM field must be excluded when minRamGB is specified
  const accWithRam = filterProducts({ category: "accessories", minRamGB: 8 });
  assert.equal(accWithRam.count, 0);

  // Bonus bundle calculator
  const bundle = calculateBundleCost({
    items: [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 },
    ],
    maxBudget: 60000,
  });
  assert.equal(bundle.totalCost, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(bundle.allItemsInStock, true);

  console.log("PASS: Catalog lookup, filtering, stock, and bundle tests passed.");
}

async function runToolValidationTests() {
  const tools = createStoreTools();
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  const filtered = JSON.parse(
    await byName.filter_products.invoke({ category: "laptop", maxPrice: 60000, minRamGB: 16 })
  );
  assert.equal(filtered.count, 2);

  await assert.rejects(async () => byName.search_product.invoke({ productName: "" }));
  await assert.rejects(async () => byName.filter_products.invoke({ category: "laptop", maxPrice: -5 }));
  await assert.rejects(async () => byName.check_stock.invoke({ productName: "   " }));
  await assert.rejects(async () =>
    byName.calculate_bundle_cost.invoke({ items: [{ productName: "MacBook Air", quantity: 0 }] })
  );

  console.log("PASS: Store tool Zod schemas and invocations passed.");
}

async function runOfflineHybridAgentTests() {
  let tavilyCalls = 0;

  const mockTavily = tool(
    async ({ query }) => {
      tavilyCalls += 1;
      return JSON.stringify({
        query,
        results: [
          {
            title: "ASUS Vivobook 16GB Price Online",
            url: "https://example.org/asus-vivobook-online",
            content: "ASUS Vivobook variants range from INR 52,990 to INR 62,990 depending on CPU generation.",
          },
        ],
      });
    },
    {
      name: "tavily_search",
      description: "Search external online prices and specifications.",
      schema: z.object({ query: z.string() }),
    }
  );

  // Case 1: Internal-only query should NOT call Tavily
  const internalModel = new ScriptedToolModel(
    [[{ name: "filter_products", args: { category: "laptop", maxPrice: 60000, minRamGB: 16 }, id: "f1" }], []],
    (toolMsgs) => {
      assert.ok(String(toolMsgs[0].content).includes("ASUS Vivobook"));
      assert.ok(String(toolMsgs[0].content).includes("Dell Inspiron"));
      return "The ASUS Vivobook costs INR 55,000, has 16GB RAM, and is in stock (5 units). The Dell Inspiron (INR 60,000) also meets your specs but is currently out of stock.";
    }
  );

  const internalAdvisor = createShoppingAdvisor({
    geminiApiKey: "test-key",
    tavilyApiKey: "test-tavily",
    modelName: "gemini-2.5-flash",
    llmInstance: internalModel,
    externalSearchTool: mockTavily,
  });

  const { server: s1, baseUrl: u1 } = await startServer(createApp({ handleShoppingPrompt: internalAdvisor }));
  try {
    const bad1 = await postChat(u1, { prompt: "   " });
    assert.equal(bad1.status, 400);

    const bad2 = await postChat(u1, "{ invalid");
    assert.equal(bad2.status, 400);

    const res = await postChat(u1, {
      prompt: "Laptop within 60000 with at least 16GB RAM?",
    });
    assert.equal(res.status, 200);
    assert.equal(tavilyCalls, 0, "Internal store query must not trigger Tavily");
    assert.ok(res.json.response.includes("ASUS Vivobook"));
  } finally {
    s1.close();
  }

  // Case 2: External comparison query triggers BOTH search_product AND tavily_search
  const comparisonModel = new ScriptedToolModel(
    [
      [
        { name: "search_product", args: { productName: "ASUS Vivobook" }, id: "s1" },
        { name: "tavily_search", args: { query: "ASUS Vivobook 16GB price India" }, id: "t1" },
      ],
      [],
    ],
    (toolMsgs) => {
      const joined = toolMsgs.map((m) => String(m.content)).join(" ");
      assert.ok(joined.includes("55000"));
      assert.ok(joined.includes("https://example.org/asus-vivobook-online"));
      return "Store price for ASUS Vivobook is INR 55,000 (5 in stock). External listings range from INR 52,990 to INR 62,990 depending on exact CPU/SKU (exact model configuration is not specified in our store catalog). Source: https://example.org/asus-vivobook-online";
    }
  );

  const comparisonAdvisor = createShoppingAdvisor({
    geminiApiKey: "test-key",
    tavilyApiKey: "test-tavily",
    modelName: "gemini-2.5-flash",
    llmInstance: comparisonModel,
    externalSearchTool: mockTavily,
  });

  const { server: s2, baseUrl: u2 } = await startServer(createApp({ handleShoppingPrompt: comparisonAdvisor }));
  try {
    const res = await postChat(u2, { prompt: "Compare ASUS Vivobook with online prices" });
    assert.equal(res.status, 200);
    assert.equal(tavilyCalls, 1);
    assert.ok(res.json.response.includes("https://example.org/asus-vivobook-online"));
  } finally {
    s2.close();
  }

  // Case 3: Upstream failure -> HTTP 502
  const { server: s3, baseUrl: u3 } = await startServer(
    createApp({
      handleShoppingPrompt: async () => {
        throw new Error("Simulated upstream error");
      },
    })
  );
  try {
    const failRes = await postChat(u3, { prompt: "Price of MacBook Air?" });
    assert.equal(failRes.status, 502);
    assert.equal(failRes.json.error.includes("Simulated"), false);
  } finally {
    s3.close();
  }

  console.log("PASS: Offline hybrid agent (internal-only, comparison, validation, 502) passed.");
}

async function runLiveAcceptanceTests() {
  const config = loadEnvConfig();
  const handleShoppingPrompt = createShoppingAdvisor({
    geminiApiKey: config.geminiApiKey,
    tavilyApiKey: config.tavilyApiKey,
    modelName: config.geminiModel,
  });

  const { server, baseUrl } = await startServer(createApp({ handleShoppingPrompt }));
  const prompts = [
    "Price of MacBook Air?",
    "Laptops under or equal to INR 60,000?",
    "Is Dell Inspiron available?",
    "Recommend an available 16GB laptop within INR 60,000",
    "Compare ASUS Vivobook with online prices",
    "Laptop and accessories within INR 60,000",
    "What is an operating system?",
  ];

  try {
    for (const prompt of prompts) {
      const { status, json } = await postChat(baseUrl, { prompt });
      assert.equal(status, 200);
      console.log(`\nPrompt: ${prompt}\nResponse:`, JSON.stringify(json, null, 2));
    }
  } finally {
    server.close();
  }
}

runCatalogBusinessRuleTests();
await runToolValidationTests();
await runOfflineHybridAgentTests();
if (process.argv.includes("--live")) {
  await runLiveAcceptanceTests();
}
