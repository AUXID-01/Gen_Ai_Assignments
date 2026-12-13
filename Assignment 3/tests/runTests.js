import assert from "node:assert/strict";
import { AIMessage, FakeToolCallingModel, tool } from "langchain";
import { z } from "zod";
import { loadEnvConfig } from "../src/config/env.js";
import { createCareerResearchService } from "../src/agents/careerAgent.js";
import { createApp } from "../src/app.js";

async function startServer(app) {
  return new Promise((resolve) => {
    const server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

async function postAnalyze(baseUrl, body) {
  const res = await fetch(`${baseUrl}/career/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

async function runOfflineAgentTests() {
  let toolExecutions = 0;

  const mockTavily = tool(
    async ({ query }) => {
      toolExecutions += 1;
      return JSON.stringify({
        query,
        results: [
          {
            title: "Backend Developer Skills in India (2026)",
            url: "https://example.org/backend-india-2026",
            content: "Employers seek Node.js, REST APIs, SQL/NoSQL databases, Docker, Redis, and automated testing.",
          },
        ],
      });
    },
    {
      name: "tavily_search",
      description: "Search current web information for role requirements.",
      schema: z.object({ query: z.string() }),
    }
  );

  // FakeToolCallingModel executes tool_calls on turn 1, then produces an AIMessage on turn 2.
  const fakeModel = new FakeToolCallingModel({
    toolCalls: [
      [{ name: "tavily_search", args: { query: "Backend Developer fresher skills India" }, id: "call_1" }],
      [],
    ],
  });

  // Override _generate on the final no-tool turn so we can verify clean final text extraction.
  const origGenerate = fakeModel._generate.bind(fakeModel);
  fakeModel._generate = async (messages, options, runManager) => {
    const hasToolMessage = messages.some((m) => m._getType?.() === "tool");
    if (hasToolMessage) {
      return {
        generations: [
          {
            text: "Market Requirements...",
            message: new AIMessage(
              [
                "1. Market Requirements: Node.js, REST APIs, SQL/NoSQL, Docker, Redis, and testing.",
                "2. Existing Strengths: JavaScript, Node.js, Express, MongoDB.",
                "3. Skill Gaps & Priorities: PostgreSQL, Docker, Redis caching, integration tests.",
                "4. 4-Week Roadmap: Week 1 SQL/Postgres -> Week 2 Auth & Testing -> Week 3 Redis & Queues -> Week 4 Docker & Deployment.",
                "5. Project Recommendations: Rate-limited Job Board API with Postgres, Redis, and Docker.",
                "6. Sources: https://example.org/backend-india-2026",
              ].join("\n")
            ),
          },
        ],
      };
    }
    return origGenerate(messages, options, runManager);
  };

  const analyze = createCareerResearchService({
    geminiApiKey: "test-gemini",
    tavilyApiKey: "test-tavily",
    modelName: "gemini-2.5-flash",
    llmInstance: fakeModel,
    searchToolInstance: mockTavily,
  });

  const app = createApp({ analyzeCareerProfile: analyze });
  const { server, baseUrl } = await startServer(app);

  try {
    // 1. Validation tests (400 before agent executes)
    const invalidCases = [
      { targetRole: "", currentSkills: ["React"], experienceLevel: "Fresher", location: "India" },
      { targetRole: "Backend", currentSkills: "Node.js", experienceLevel: "Fresher", location: "India" },
      { targetRole: "Backend", currentSkills: ["Node.js", "   "], experienceLevel: "Fresher", location: "India" },
      { targetRole: "Backend", currentSkills: ["Node.js"], experienceLevel: "", location: "India" },
      { targetRole: "Backend", currentSkills: ["Node.js"], experienceLevel: "Fresher", location: "   " },
      { targetRole: "Backend", currentSkills: [], experienceLevel: "Fresher", location: "India", weeksAvailable: 0 },
      "{ malformed json",
    ];

    for (const payload of invalidCases) {
      const { status } = await postAnalyze(baseUrl, payload);
      assert.equal(status, 400);
      assert.equal(toolExecutions, 0, "Agent must not run on invalid payload");
    }

    // 2. Valid request with full agent + tool loop
    const okRes = await postAnalyze(baseUrl, {
      targetRole: "Backend Developer",
      currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
      experienceLevel: "Fresher",
      location: "India",
      weeksAvailable: 4,
    });
    assert.equal(okRes.status, 200);
    assert.equal(toolExecutions, 1, "Expected createAgent to invoke search tool");
    assert.ok(okRes.json.response.includes("https://example.org/backend-india-2026"));
    assert.equal("messages" in okRes.json, false, "Must not expose raw agent messages");

    // 3. Empty currentSkills array is allowed
    fakeModel.index = 0;
    const beginnerRes = await postAnalyze(baseUrl, {
      targetRole: "AI Engineer",
      currentSkills: [],
      experienceLevel: "Fresher",
      location: "India",
    });
    assert.equal(beginnerRes.status, 200);
    assert.equal(toolExecutions, 2);

    // 4. Upstream agent error -> HTTP 502
    const failingApp = createApp({
      analyzeCareerProfile: async () => {
        throw new Error("Simulated Tavily/Gemini failure");
      },
    });
    const { server: failServer, baseUrl: failUrl } = await startServer(failingApp);
    try {
      const errRes = await postAnalyze(failUrl, {
        targetRole: "Frontend Developer",
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India",
      });
      assert.equal(errRes.status, 502);
      assert.equal(errRes.json.error.includes("Simulated"), false);
    } finally {
      failServer.close();
    }

    console.log("PASS: All offline validation, createAgent tool-loop, and 502 tests passed.");
  } finally {
    server.close();
  }
}

async function runLiveTests() {
  const config = loadEnvConfig();
  const analyze = createCareerResearchService({
    geminiApiKey: config.geminiApiKey,
    tavilyApiKey: config.tavilyApiKey,
    modelName: config.geminiModel,
  });

  const app = createApp({ analyzeCareerProfile: analyze });
  const { server, baseUrl } = await startServer(app);

  const scenarios = [
    {
      name: "Backend role with Node.js skills (India)",
      payload: {
        targetRole: "Backend Developer",
        currentSkills: ["JavaScript", "Node.js", "Express", "MongoDB"],
        experienceLevel: "Fresher",
        location: "India",
      },
      expectedStatus: 200,
    },
    {
      name: "AI Engineer with no AI skills",
      payload: {
        targetRole: "AI Engineer",
        currentSkills: [],
        experienceLevel: "Fresher",
        location: "Bengaluru, India",
      },
      expectedStatus: 200,
    },
    {
      name: "Missing targetRole (HTTP 400)",
      payload: {
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India",
      },
      expectedStatus: 400,
    },
  ];

  try {
    for (const s of scenarios) {
      const { status, json } = await postAnalyze(baseUrl, s.payload);
      assert.equal(status, s.expectedStatus);
      console.log(`\n--- ${s.name} (HTTP ${status}) ---`);
      console.log(JSON.stringify(json, null, 2));
    }
  } finally {
    server.close();
  }
}

await runOfflineAgentTests();
if (process.argv.includes("--live")) {
  await runLiveTests();
}
