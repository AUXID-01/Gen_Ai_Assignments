import { Router } from "express";
import { validateShoppingPayload } from "../validators/shoppingValidator.js";

export function createShoppingRouter(handleShoppingPrompt) {
  const router = Router();

  router.post("/chat", async (req, res) => {
    const validation = validateShoppingPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const responseText = await handleShoppingPrompt(validation.prompt);
      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Shopping advisor returned an empty response." });
      }
      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("[shopping/chat] Agent error:", error?.message || "Unknown error");
      return res.status(502).json({ error: "Unable to process shopping request right now." });
    }
  });

  return router;
}
