import { Router } from "express";
import { validateInterviewPayload } from "../validators/interviewValidator.js";

export function createInterviewRouter(evaluateCandidateAnswer) {
  const router = Router();

  router.post("/evaluate", async (req, res) => {
    const validation = validateInterviewPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const feedback = await evaluateCandidateAnswer(validation.data);

      if (typeof feedback !== "string" || feedback.trim().length === 0) {
        return res.status(502).json({
          error: "Upstream evaluation model returned an empty response.",
        });
      }

      return res.status(200).json({ response: feedback.trim() });
    } catch (error) {
      console.error("[interview/evaluate] Evaluation failed:", error?.message || "Unknown error");
      return res.status(502).json({
        error: "Unable to evaluate the interview answer at the moment.",
      });
    }
  });

  return router;
}
