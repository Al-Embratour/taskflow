import type { Request, Response } from "express";
import { getUserId } from "../middlewares/authenticate.js";
import { taskService } from "../services/task.service.js";
import type {
  CreateTaskInput,
  ListTasksQuery,
  TaskIdParams,
  UpdateTaskInput,
} from "../validators/task.validator.js";

// By the time these run, `validate` has already checked the input and `authenticate` has set the user.

export const taskController = {
  async list(req: Request, res: Response): Promise<void> {
    const { status } = req.query as ListTasksQuery;
    res.json({ tasks: await taskService.list(getUserId(req), status) });
  },

  async get(req: Request, res: Response): Promise<void> {
    const { id } = req.params as TaskIdParams;
    res.json({ task: await taskService.get(getUserId(req), id) });
  },

  async create(req: Request, res: Response): Promise<void> {
    const task = await taskService.create(getUserId(req), req.body as CreateTaskInput);
    res.status(201).json({ task });
  },

  async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params as TaskIdParams;
    res.json({ task: await taskService.update(getUserId(req), id, req.body as UpdateTaskInput) });
  },

  async remove(req: Request, res: Response): Promise<void> {
    const { id } = req.params as TaskIdParams;
    await taskService.remove(getUserId(req), id);
    res.status(204).end();
  },
};
