# Assignment 4 — AI University Helpdesk Agent (Ayush)

An Express backend powered by LangChain `createAgent()`, `@langchain/google` (`ChatGoogle`), and a custom Zod-validated `get_university_information` tool.

## Features

- Custom tool `get_university_information` built with LangChain's `tool()` helper and `zod` input validation.
- Deterministic JavaScript policy lookup (`src/data/universityData.js`) with case normalization and common topic aliases (e.g., `exams` → `examination`).
- Automatic multi-topic tool selection via `createAgent()` without pasting policy values into the system prompt and without Tavily search.
- Terminal tool execution logging (`[Tool: get_university_information] Requested topic="..."`).

## Structure

```text
Assignment 4/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── agents/helpdeskAgent.js
│   ├── config/env.js
│   ├── data/universityData.js
│   ├── routes/helpdeskRoutes.js
│   ├── tools/universityTool.js
│   └── validators/helpdeskValidator.js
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
   - `PORT=3007`
   - `GEMINI_API_KEY=<your_gemini_key>`
   - `GEMINI_MODEL=gemini-2.5-flash`
3. Start the server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline lookup, Zod tool validation, and multi-tool agent tests:
     ```bash
     npm test
     ```
   - Live Gemini agent tests (requires valid `GEMINI_API_KEY`):
     ```bash
     npm run test:live
     ```

## API

### `POST /helpdesk/chat`

Request:
```json
{
  "prompt": "What happens if my attendance is 70%?"
}
```

Response (`200 OK`):
```json
{
  "response": "..."
}
```
