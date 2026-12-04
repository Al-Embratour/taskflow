import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { AppError } from "../errors/app-errors.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF protection (stops other websites from making your browser change data).
 * It works in layers, together with the SameSite=Strict cookie:
 *  1. If the browser sends an Origin header, it must be our frontend.
 *  2. Requests that change data must carry the custom X-Requested-With header. A forged
 *     cross-site form cannot add it, and a cross-site fetch needs a CORS preflight that only
 *     our frontend origin passes.
 */
export function csrfGuard(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get("origin");
  if (origin && origin !== env.CLIENT_ORIGIN) throw new AppError(403, "Request origin is not allowed");
  if (req.get("x-requested-with") !== "XMLHttpRequest") throw new AppError(403, "Missing CSRF header");
  next();
}
