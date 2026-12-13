# Assignment 1 — AI Customer Support Assistant (Ayush)

An Express backend powered by the native `@google/genai` SDK that drafts policy-grounded e-commerce customer support replies in `professional`, `friendly`, or `apologetic` tones.

## Features

- Reusable `GoogleGenAI` client initialized once at startup (`src/services/geminiClient.js`).
- Strict pre-invocation input validation (`400 Bad Request`) for `customerName`, `complaint`, `tone`, and malformed JSON.
- Policy-grounded prompt with separate `<company_policies>`, `<requested_tone>`, and `<customer_data>` sections.
- Generic `502 Bad Gateway` handling for upstream model failures or empty responses.

## Project Structure

```text
Assignment 1/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── config/env.js
│   ├── constants/policies.js
│   ├── routes/supportRoutes.js
│   ├── services/geminiClient.js
│   └── validators/supportValidator.js
└── tests/
    └── runTests.js
```

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env` from `.env.example` and add your Gemini API key:
   ```bash
   cp .env.example .env
   ```
   Variables:
   - `PORT` (default `3001`)
   - `GEMINI_API_KEY` (required)
   - `GEMINI_MODEL` (default `gemini-2.5-flash`)
3. Start the server:
   ```bash
   npm start
   ```
4. Run the test suite:
   ```bash
   npm test
   ```

## API Reference

### `POST /support/reply`

Request body:
```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```

Success response (`200 OK`):
```json
{
  "response": "Dear Rahul, ..."
}
```

Error responses:
- `400 Bad Request`: Missing, blank, or non-string fields, unsupported `tone`, or invalid JSON.
- `502 Bad Gateway`: Upstream Gemini API failure or empty model response.
