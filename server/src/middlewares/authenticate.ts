import type { NextFunction, Request, Response } from "express";
import { SESSION_COOKIE_NAME } from "../config/constants.js";
import { UnauthorizedError } from "../errors/app-errors.js";
import { clearSessionCookie } from "../utils/cookies.js";
import { verifySessionToken } from "../utils/token.js";
import { userRepository } from "../repositories/user.repository.js";

/** Blocks the request unless it carries a valid login cookie. On success sets `req.userId`. */
export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token: unknown = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof token !== "string") throw new UnauthorizedError();
  try {
    const { userId, tokenVersion } = verifySessionToken(token);

    const currentTokenVersion = await userRepository.getTokenVersion(userId);

    if (currentTokenVersion === null || currentTokenVersion !== tokenVersion) {
      throw new UnauthorizedError();
    }

    req.userId = userId;
  } catch {
    clearSessionCookie(res);
    throw new UnauthorizedError("Your session has expired. Please sign in again.");
  }

  next();
}

/** Use inside controllers that sit behind `authenticate`. */
export function getUserId(req: Request): string {
  if (!req.userId) throw new UnauthorizedError();
  return req.userId;
}
