import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const baseOptions = { standardHeaders: "draft-7", legacyHeaders: false } as const;

/** Applies to every route: limits overall request volume per IP. */
export const globalRateLimiter = rateLimit({
  ...baseOptions,
  windowMs: 60 * 1000,
  limit: env.RATE_LIMIT_GLOBAL_MAX,
  message: { error: "Too many requests. Please slow down." },
});

/** Stricter limit for login/register to slow down password guessing. */
export const authRateLimiter = rateLimit({
  ...baseOptions,
  windowMs: 15 * 60 * 1000,
  limit: env.RATE_LIMIT_AUTH_MAX,
  message: { error: "Too many attempts. Try again in 15 minutes." },
});
