# Assignment 2 — AI Interview Feedback System (Ayush)

An Express backend built with LangChain (`langchain` + `@langchain/google`) that evaluates technical interview answers and returns structured, rubric-guided feedback.

## Features

- Reusable `ChatGoogle` model initialized once outside request handlers (`src/services/evaluatorService.js`).
- Evaluates answers using `llm.invoke()` with `SystemMessage` and `HumanMessage`.
- Supports optional `referenceAnswer` (bonus requirement) kept distinct from candidate text.
- Pre-invocation validation (`400 Bad Request`) for `topic`, `difficulty`, `question`, `candidateAnswer`, optional `referenceAnswer`, and malformed JSON.
- Prompt-injection safeguards treating `<candidate_answer>` strictly as untrusted data.

## Project Structure

```text
Assignment 2/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/env.js
│   ├── constants/rubric.js
│   ├── routes/interviewRoutes.js
│   ├── services/evaluatorService.js
│   ├── utils/extractMessageText.js
│   └── validators/interviewValidator.js
└── tests/
    └── runTests.js
```

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and configure your Gemini key:
   ```bash
   cp .env.example .env
   ```
   Variables:
   - `PORT` (default `3003`)
   - `GEMINI_API_KEY` (or `GOOGLE_API_KEY`)
   - `GEMINI_MODEL` (default `gemini-2.5-flash`)
3. Start the server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline validation, LangChain contract, and error-handling tests:
     ```bash
     npm test
     ```
   - Live Gemini evaluation tests (requires a valid API key):
     ```bash
     npm run test:live
     ```

## API Reference

### `POST /interview/evaluate`

Request body:
```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function."
}
```
Optional field: `"referenceAnswer": "..."`

Success response (`200 OK`):
```json
{
  "response": "Score: 4/10\nVerdict: Partially correct\nStrengths: ...\nMissing concepts: ...\nImproved answer: ...\nFollow-up: ..."
}
```
