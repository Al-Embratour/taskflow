import { z } from "zod";
import {
  TASK_DESCRIPTION_MAX,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_TITLE_MAX,
} from "../config/constants.js";

// Validation rules for task requests live here.

const title = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(TASK_TITLE_MAX, `Title must be ${TASK_TITLE_MAX} characters or fewer`);
const description = z
  .string()
  .trim()
  .max(TASK_DESCRIPTION_MAX, `Description must be ${TASK_DESCRIPTION_MAX} characters or fewer`);
const status = z.enum(TASK_STATUSES, "Status must be todo, in_progress or done");
const priority = z.enum(TASK_PRIORITIES, "Priority must be low, medium or high");
const dueDate = z.iso.date("Use the format YYYY-MM-DD").nullable(); // rejects impossible dates like 2026-02-31

// strictObject rejects unknown fields (for example a `userId` someone tries to sneak in).
export const createTaskSchema = z.strictObject({
  title,
  description: description.default(""),
  status: status.default("todo"),
  priority: priority.default("medium"),
  dueDate: dueDate.default(null),
});

export const updateTaskSchema = z
  .strictObject({
    title: title.optional(),
    description: description.optional(),
    status: status.optional(),
    priority: priority.optional(),
    dueDate: dueDate.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Provide at least one field to update");

export const taskIdParamsSchema = z.object({ id: z.uuid("Invalid task id") });
export const listTasksQuerySchema = z.strictObject({ status: status.optional() });

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskIdParams = z.infer<typeof taskIdParamsSchema>;
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
