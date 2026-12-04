import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../errors/app-errors.js";

// The ONE place where errors become HTTP responses. Every response uses the shape
//   { "error": "message", "fields"?: { "fieldName": "message" } }
// Unexpected errors are logged on the server and the client only sees a generic message.

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ error: "Not found" });
}

function describeBodyParserError(error: unknown): { status: number; message: string } | null {
  const type = typeof error === "object" && error !== null ? (error as { type?: unknown }).type : undefined;
  if (type === "entity.parse.failed") return { status: 400, message: "Request body is not valid JSON" };
  if (type === "entity.too.large") return { status: 413, message: "Request body is too large" };
  return null;
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) {
      fields[issue.path.join(".") || "_"] ??= issue.message; // keep the first message per field
    }
    res.status(400).json({ error: "Please check the highlighted fields", fields });
    return;
  }

  if (error instanceof AppError) {
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  const bodyError = describeBodyParserError(error);
  if (bodyError) {
    res.status(bodyError.status).json({ error: bodyError.message });
    return;
  }

  console.error("Unhandled error:", error); // full details stay in the server log only
  res.status(500).json({ error: "Something went wrong on our side" });
}
