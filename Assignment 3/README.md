# Assignment 3 — AI Career Research Assistant (Ayush)

An Express backend powered by LangChain `createAgent()`, `@langchain/google` (`ChatGoogle`), and `@langchain/tavily` (`TavilySearch`) that researches live market requirements and generates a skill-gap analysis and learning roadmap.

## Features

- Uses LangChain `createAgent()` with `TavilySearch` (`maxResults: 5`, `topic: "general"`, `searchDepth: "basic"`).
- Validates `targetRole`, `experienceLevel`, `location`, `currentSkills` (allows empty `[]` for beginners), and optional `weeksAvailable` (bonus, 1–52 weeks) before running the agent.
- Logs tool start, result previews, and errors in the terminal via LangChain callbacks (`src/utils/agentResponse.js`).
- Returns only the final extracted AI response (`{ "response": "..." }`), hiding raw tool messages.

## Project Structure

```text
Assignment 3/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── agents/careerAgent.js
│   ├── config/env.js
│   ├── routes/careerRoutes.js
│   ├── utils/agentResponse.js
│   └── validators/careerValidator.js
└── tests/
    └── runTests.js
```

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   - `PORT=3005`
   - `GEMINI_API_KEY=<your_gemini_key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
   - `TAVILY_API_KEY=<your_tavily_key>`
3. Start the server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline validation + `createAgent` ReAct tool-loop tests:
     ```bash
     npm test
     ```
   - Live Gemini + Tavily tests (requires valid keys):
     ```bash
     npm run test:live
     ```

## API Reference

### `POST /career/analyze`

Request JSON:
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```
Optional field: `"weeksAvailable": 6`

Success response (`200 OK`):
```json
{
  "response": "..."
}
```
