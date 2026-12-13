# Assignment 5 — AI Smart Expense Assistant (Ayush)

An Express backend combining deterministic INR expense calculations with a multi-tool LangChain `createAgent()` powered by `ChatGoogle`.

## Tools Implemented

1. `get_total_expenses` — Total monthly expenditure (`INR 13,500` on starter data).
2. `get_category_expenses` — Expenditure for a specific category (or not-found report for unrecorded categories like `rent`).
3. `get_expense_breakdown` — Category totals sorted descending, highlighting the highest category (`shopping` at `INR 5,500`).
4. `get_budget_status` — Monthly budget (`INR 20,000`), total spent, remaining balance (`INR 6,500`), and optional `proposedAmount` affordability arithmetic.
5. `add_expense` *(Bonus)* — Validates positive finite amounts and enforces explicit request authorization (`allowExpenseMutation: true`) in application logic before modifying in-memory data.

## Structure

```text
Assignment 5/
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── agents/expenseAgent.js
│   ├── config/env.js
│   ├── data/expensesData.js
│   ├── routes/expenseRoutes.js
│   ├── services/expenseCalculator.js
│   ├── tools/expenseTools.js
│   └── validators/expenseValidator.js
└── tests/
    └── runTests.js
```

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example` (`PORT=3009`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-2.5-flash`).
3. Run server:
   ```bash
   npm start
   ```
4. Run tests:
   - Offline calculation, Zod tool validation, and multi-tool agent checks:
     ```bash
     npm test
     ```
   - Live Gemini tests:
     ```bash
     npm run test:live
     ```

## API

### `POST /expenses/chat`

Request:
```json
{
  "prompt": "Where am I spending the most money and how much budget is left?"
}
```
Optional field for bonus expense mutation: `"allowExpenseMutation": true`

Response (`200 OK`):
```json
{
  "response": "..."
}
```
