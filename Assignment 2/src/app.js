import express from "express";
import { createInterviewRouter } from "./routes/interviewRoutes.js";

export function createApp({ evaluateCandidateAnswer }) {
  const app = express();

  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON syntax in request body." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/interview", createInterviewRouter(evaluateCandidateAnswer));

  return app;
}
