import type { CookieOptions, Response } from "express";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_MS } from "../config/constants.js";
import { isProduction } from "../config/env.js";

// Security flags for the login cookie:
//  - httpOnly: JavaScript in the page can never read it (protects against XSS token theft)
//  - secure:   only sent over HTTPS (enabled in production)
//  - sameSite: "strict" means other websites can never make the browser send it
//    (switch to "lax" if you need logged-in users to arrive from links on other sites)
export function getSessionCookieOptions(production = isProduction): CookieOptions {
  return { httpOnly: true, secure: production, sameSite: "strict", path: "/" };
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, { ...getSessionCookieOptions(), maxAge: SESSION_MAX_AGE_MS });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions());
}
