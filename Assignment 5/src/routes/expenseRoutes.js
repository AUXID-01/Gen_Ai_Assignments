import { Router } from "express";
import { validateExpenseRequest } from "../validators/expenseValidator.js";

export function createExpenseRouter(handleExpenseQuery) {
  const router = Router();

  router.post("/chat", async (req, res) => {
    const validation = validateExpenseRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const responseText = await handleExpenseQuery(validation.data);
      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Expense agent returned an empty answer." });
      }
      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("[expenses/chat] Agent error:", error?.message || "Unknown error");
      return res.status(502).json({ error: "Unable to process expense query right now." });
    }
  });

  return router;
}
