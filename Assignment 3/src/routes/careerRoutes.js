import { Router } from "express";
import { validateCareerPayload } from "../validators/careerValidator.js";

export function createCareerRouter(analyzeCareerProfile) {
  const router = Router();

  router.post("/analyze", async (req, res) => {
    const validation = validateCareerPayload(req.body);

    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const analysis = await analyzeCareerProfile(validation.data);

      if (typeof analysis !== "string" || analysis.trim().length === 0) {
        return res.status(502).json({
          error: "Career research agent produced an empty response.",
        });
      }

      return res.status(200).json({ response: analysis.trim() });
    } catch (error) {
      console.error("[career/analyze] Agent error:", error?.message || "Unknown error");
      return res.status(502).json({
        error: "Unable to complete career research at the moment.",
      });
    }
  });

  return router;
}
