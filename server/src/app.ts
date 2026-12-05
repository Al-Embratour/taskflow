import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Express, type RequestHandler } from "express";
import { JSON_BODY_LIMIT } from "./config/constants.js";
import { env } from "./config/env.js";
import { csrfGuard } from "./middlewares/csrf.js";
import { errorHandler, notFoundHandler } from "./middlewares/error-handler.js";
import { globalRateLimiter } from "./middlewares/rate-limit.js";
import { apiRouter, healthRouter } from "./routes/index.js";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const helmet = require("helmet") as () => RequestHandler;

/** Builds the Express app without starting it (so tests can start it on any port). */
export function createApp(): Express {
  const app = express();

  app.disable("x-powered-by");
  app.set("trust proxy", env.TRUST_PROXY); // so rate limiting sees the real client IP behind a proxy

  // Order matters: security and parsing first, then routes, then error handling last.
  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN, // only our frontend, never "*"
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE"],
      allowedHeaders: ["Content-Type", "X-Requested-With"],
    }),
  );
  app.use(globalRateLimiter);
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(cookieParser());
  app.use(csrfGuard);

  app.use("/health", healthRouter);
  app.use("/api", apiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
const app = createApp();

export default app;