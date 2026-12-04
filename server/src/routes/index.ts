import { Router } from "express";
import { healthController } from "../controllers/health.controller.js";
import { authRoutes } from "./auth.routes.js";
import { taskRoutes } from "./task.routes.js";

// The full URL map of the API. To add a new resource, create <name>.routes.ts and mount it here.
export const apiRouter = Router();
apiRouter.use("/auth", authRoutes);
apiRouter.use("/tasks", taskRoutes);

export const healthRouter = Router();
healthRouter.get("/", healthController.check);
