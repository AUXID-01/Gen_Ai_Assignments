import { Router } from "express";
import { validateSupportPayload } from "../validators/supportValidator.js";

export function createSupportRouter(generateSupportReply) {
  const router = Router();

  router.post("/reply", async (req, res) => {
    const validation = validateSupportPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const replyText = await generateSupportReply(validation.data);

      if (typeof replyText !== "string" || replyText.trim().length === 0) {
        return res.status(502).json({
          error: "Upstream AI service returned an empty response.",
        });
      }

      return res.status(200).json({ response: replyText.trim() });
    } catch (error) {
      console.error("[support/reply] Upstream generation failed:", error?.message || "Unknown error");
      return res.status(502).json({
        error: "Unable to generate a support reply at the moment.",
      });
    }
  });

  return router;
}
