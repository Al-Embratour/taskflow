import { NotFoundError } from "../errors/app-errors.js";
import { taskRepository } from "../repositories/task.repository.js";
import type { Task, TaskStatus } from "../types/models.js";
import type { CreateTaskInput, UpdateTaskInput } from "../validators/task.validator.js";

// Business rules for tasks. Every method receives the signed-in user's id and passes it down,
// so a user can only ever work with their own tasks.
// "Not found" is also what you get for someone else's task: we never confirm it exists.

export const taskService = {
  list(userId: string, status?: TaskStatus): Promise<Task[]> {
    return taskRepository.list(userId, status);
  },

  async get(userId: string, id: string): Promise<Task> {
    const task = await taskRepository.findById(userId, id);
    if (!task) throw new NotFoundError("Task not found");
    return task;
  },

  create(userId: string, input: CreateTaskInput): Promise<Task> {
    return taskRepository.create(userId, input);
  },

  async update(userId: string, id: string, changes: UpdateTaskInput): Promise<Task> {
    const task = await taskRepository.update(userId, id, changes);
    if (!task) throw new NotFoundError("Task not found");
    return task;
  },

  async remove(userId: string, id: string): Promise<void> {
    const deleted = await taskRepository.remove(userId, id);
    if (!deleted) throw new NotFoundError("Task not found");
  },
};
