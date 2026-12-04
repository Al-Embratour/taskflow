import type { RequestHandler } from "express";
import type { z } from "zod";

interface Schemas {
  body?: z.ZodType;
  params?: z.ZodType;
  query?: z.ZodType;
}

/**
 * Checks the request against Zod schemas BEFORE the controller runs. On success the cleaned,
 * typed values replace the originals; on failure a ZodError goes to the error handler (HTTP 400).
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    if (schemas.body) req.body = schemas.body.parse(req.body);
    if (schemas.params) req.params = schemas.params.parse(req.params) as typeof req.params;
    if (schemas.query) {
      // Express 5 exposes req.query as a read-only getter, so we replace it with our parsed copy.
      Object.defineProperty(req, "query", { value: schemas.query.parse(req.query), configurable: true });
    }
    next();
  };
}
