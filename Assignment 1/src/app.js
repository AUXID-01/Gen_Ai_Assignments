import express from "express";
import { createSupportRouter } from "./routes/supportRoutes.js";

export function createApp({ generateSupportReply }) {
  const app = express();

  app.use(express.json());

  // Catch malformed JSON request bodies before routes execute.
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON syntax in request body." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok" });
  });

  app.use("/support", createSupportRouter(generateSupportReply));

  return app;
}
