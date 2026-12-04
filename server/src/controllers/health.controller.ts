import type { Request, Response } from "express";
import { checkDatabaseConnection } from "../db/pool.js";

export const healthController = {
  /** Used by load balancers and uptime monitors. Returns 503 if PostgreSQL cannot be reached. */
  async check(_req: Request, res: Response): Promise<void> {
    try {
      await checkDatabaseConnection();
      res.json({ status: "ok", database: "up" });
    } catch {
      res.status(503).json({ status: "degraded", database: "down" });
    }
  },
};
