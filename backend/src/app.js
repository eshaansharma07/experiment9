import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";

const app = express();

app.set("trust proxy", 1);

// Keep the middleware stack lean and production-friendly.
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(morgan(env.logLevel));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// ALB can use this endpoint for health checks.
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "backend",
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });
});

app.get("/api", (_req, res) => {
  res.status(200).json({
    message: "Experiment 9 backend is running.",
  });
});

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((error, _req, res, _next) => {
  const statusCode = error.statusCode || 500;
  const message =
    env.nodeEnv === "production" ? "Internal server error" : error.message;

  res.status(statusCode).json({ message });
});

export default app;
