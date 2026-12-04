import { Router } from "express";
import { taskController } from "../controllers/task.controller.js";
import { authenticate } from "../middlewares/authenticate.js";
import { validate } from "../middlewares/validate.js";
import {
  createTaskSchema,
  listTasksQuerySchema,
  taskIdParamsSchema,
  updateTaskSchema,
} from "../validators/task.validator.js";

export const taskRoutes = Router();

taskRoutes.use(authenticate); // every task route requires a signed-in user

taskRoutes.get("/", validate({ query: listTasksQuerySchema }), taskController.list);
taskRoutes.post("/", validate({ body: createTaskSchema }), taskController.create);
taskRoutes.get("/:id", validate({ params: taskIdParamsSchema }), taskController.get);
taskRoutes.patch(
  "/:id",
  validate({ params: taskIdParamsSchema, body: updateTaskSchema }),
  taskController.update,
);
taskRoutes.delete("/:id", validate({ params: taskIdParamsSchema }), taskController.remove);
