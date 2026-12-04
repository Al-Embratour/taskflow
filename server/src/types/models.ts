import type { TASK_PRIORITIES, TASK_STATUSES } from "../config/constants.js";

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

/** A user as it is safe to send to the browser. */
export interface User {
  id: string;
  username: string;
  email: string;
}

/** A user row including the password hash. Never send this to the browser. */
export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null; // "YYYY-MM-DD"
  createdAt: Date;
  updatedAt: Date;
}
