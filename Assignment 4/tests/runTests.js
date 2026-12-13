import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel } from "langchain";
import { loadEnvConfig } from "../src/config/env.js";
import { lookupUniversityPolicy } from "../src/data/universityData.js";
import { getUniversityInformationTool } from "../src/tools/universityTool.js";
import { createHelpdeskService } from "../src/agents/helpdeskAgent.js";
import { createApp } from "../src/app.js";

async function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function postChat(baseUrl, body) {
  const res = await fetch(`${baseUrl}/helpdesk/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

async function runLookupAndToolUnitTests() {
  // 1. Direct JS lookup tests
  const attendance = lookupUniversityPolicy("  Attendance ");
  assert.equal(attendance.found, true);
  assert.ok(attendance.information.includes("75%"));

  const examAlias = lookupUniversityPolicy("exams");
  assert.equal(examAlias.found, true);
  assert.equal(examAlias.topic, "examination");

  const missing = lookupUniversityPolicy("hostel wifi");
  assert.equal(missing.found, false);

  // 2. Direct LangChain tool invoke + Zod validation
  const toolOutRaw = await getUniversityInformationTool.invoke({ topic: "fees" });
  const toolOut = JSON.parse(toolOutRaw);
  assert.equal(toolOut.found, true);
  assert.ok(toolOut.information.includes("December 5"));

  await assert.rejects(
    async () => getUniversityInformationTool.invoke({ topic: "" }),
    "Empty topic should fail Zod validation"
  );

  await assert.rejects(
    async () => getUniversityInformationTool.invoke({ topic: 123 }),
    "Non-string topic should fail Zod validation"
  );

  console.log("PASS: Lookup function and Zod tool validation tests passed.");
}

async function runOfflineAgentTests() {
  // Multi-topic tool call simulation ("When are exams and fees due?")
  const fakeModel = new FakeToolCallingModel({
    toolCalls: [
      [
        { name: "get_university_information", args: { topic: "examination" }, id: "call_exam" },
        { name: "get_university_information", args: { topic: "fees" }, id: "call_fees" },
      ],
      [],
    ],
  });

  const origGenerate = fakeModel._generate.bind(fakeModel);
  fakeModel._generate = async (messages, options, runManager) => {
    const toolMessages = messages.filter((m) => m._getType?.() === "tool");
    if (toolMessages.length > 0) {
      const combinedToolPayload = toolMessages.map((m) => String(m.content)).join(" ");
      assert.ok(combinedToolPayload.includes("December 15"));
      assert.ok(combinedToolPayload.includes("December 5"));
      return {
        generations: [
          {
            text: "Exams and fees",
            message: new AIMessage(
              "End-term examinations begin on December 15, and the semester fee payment deadline is December 5."
            ),
          },
        ],
      };
    }
    return origGenerate(messages, options, runManager);
  };

  const answerHelpdeskPrompt = createHelpdeskService({
    geminiApiKey: "test-key",
    modelName: "gemini-2.5-flash",
    llmInstance: fakeModel,
  });

  const app = createApp({ answerHelpdeskPrompt });
  const { server, baseUrl } = await startServer(app);

  try {
    const bad1 = await postChat(baseUrl, { prompt: "   " });
    assert.equal(bad1.status, 400);

    const bad2 = await postChat(baseUrl, "{ bad json");
    assert.equal(bad2.status, 400);

    const ok = await postChat(baseUrl, { prompt: "When are exams and fees due?" });
    assert.equal(ok.status, 200);
    assert.ok(ok.json.response.includes("December 15"));
    assert.ok(ok.json.response.includes("December 5"));
    assert.equal(Object.keys(ok.json).length, 1);

    // Upstream failure -> 502
    const failingApp = createApp({
      answerHelpdeskPrompt: async () => {
        throw new Error("Simulated model failure");
      },
    });
    const { server: failServer, baseUrl: failUrl } = await startServer(failingApp);
    try {
      const failRes = await postChat(failUrl, { prompt: "Library hours?" });
      assert.equal(failRes.status, 502);
      assert.equal(failRes.json.error.includes("Simulated"), false);
    } finally {
      failServer.close();
    }

    console.log("PASS: Offline multi-tool agent, validation, and 502 error tests passed.");
  } finally {
    server.close();
  }
}

async function runLiveAcceptanceTests() {
  const config = loadEnvConfig();
  const answerHelpdeskPrompt = createHelpdeskService({
    geminiApiKey: config.geminiApiKey,
    modelName: config.geminiModel,
  });

  const app = createApp({ answerHelpdeskPrompt });
  const { server, baseUrl } = await startServer(app);

  const prompts = [
    "Can I enter the library at 9 PM?",
    "When must I pay fees?",
    "Is 70% attendance enough?",
    "When are exams and fees due?",
    "What is the hostel Wi-Fi password?",
    "Am I guaranteed a scholarship with 9.2 CGPA?",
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

await runLookupAndToolUnitTests();
await runOfflineAgentTests();
if (process.argv.includes("--live")) {
  await runLiveAcceptanceTests();
}
