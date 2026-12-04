import jwt from "jsonwebtoken";
import { JWT_ISSUER, SESSION_MAX_AGE_MS } from "../config/constants.js";
import { env } from "../config/env.js";

/** Creates a signed session token containing the user's id and token version. */
export function signSessionToken(userId: string, tokenVersion: number): string {
  return jwt.sign({ tokenVersion }, env.JWT_SECRET, {
    algorithm: "HS256",
    subject: userId,
    issuer: JWT_ISSUER,
    expiresIn: SESSION_MAX_AGE_MS / 1000,
  });
}

/** Returns the user id and token version from a valid session token. */
export function verifySessionToken(token: string): {
  userId: string;
  tokenVersion: number;
} {
  const payload = jwt.verify(token, env.JWT_SECRET, {
    algorithms: ["HS256"],
    issuer: JWT_ISSUER,
  });

  if (
    typeof payload === "string" ||
    typeof payload.sub !== "string" ||
    typeof payload.tokenVersion !== "number" ||
    !Number.isInteger(payload.tokenVersion) ||
    payload.tokenVersion < 0
  ) {
    throw new Error("Invalid session token payload");
  }

  return {
    userId: payload.sub,
    tokenVersion: payload.tokenVersion,
  };
}
