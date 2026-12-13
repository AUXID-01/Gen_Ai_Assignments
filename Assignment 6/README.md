# Assignment 6 — AI Shopping Advisor and Market Comparison Agent (Ayush)

An Express backend uniting deterministic store catalog tools with `TavilySearch` inside a single LangChain `createAgent()` powered by `ChatGoogle`.

## Tools Implemented

1. `search_product` — Exact/partial internal catalog lookup by name.
2. `filter_products` — Deterministic filtering by category, inclusive `maxPrice`, and optional `minRamGB`, returning stock metadata.
3. `check_stock` — Stock count and availability lookup.
4. `calculate_bundle_cost` *(Bonus)* — Deterministic multi-item INR total, stock check, and budget check.
5. `TavilySearch` — External web search reserved for market/online price comparison queries.

## Structure

```text
Assignment 6/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── agents/shoppingAgent.js
│   ├── config/env.js
│   ├── data/products.js
│   ├── routes/shoppingRoutes.js
│   ├── services/catalogService.js
│   ├── tools/storeTools.js
│   └── validators/shoppingValidator.js
└── tests/
    └── runTests.js
```

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example` (`PORT=3011`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`, `TAVILY_API_KEY`).
3. Start server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline catalog, Zod schema, internal-only, and hybrid comparison tests:
     ```bash
     npm test
     ```
   - Live Gemini + Tavily tests:
     ```bash
     npm run test:live
     ```

## API

### `POST /shopping/chat`

Request:
```json
{
  "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
}
```

Response (`200 OK`):
```json
{
  "response": "..."
}
```
