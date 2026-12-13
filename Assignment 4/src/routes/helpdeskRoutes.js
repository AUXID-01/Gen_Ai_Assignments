import { Router } from "express";
import { validateHelpdeskPayload } from "../validators/helpdeskValidator.js";

export function createHelpdeskRouter(answerHelpdeskPrompt) {
  const router = Router();

  router.post("/chat", async (req, res) => {
    const validation = validateHelpdeskPayload(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const responseText = await answerHelpdeskPrompt(validation.prompt);
      if (typeof responseText !== "string" || responseText.trim().length === 0) {
        return res.status(502).json({ error: "Helpdesk agent returned an empty response." });
      }
      return res.status(200).json({ response: responseText.trim() });
    } catch (error) {
      console.error("[helpdesk/chat] Agent error:", error?.message || "Unknown error");
      return res.status(502).json({ error: "Unable to process helpdesk request right now." });
    }
  });

  return router;
}
