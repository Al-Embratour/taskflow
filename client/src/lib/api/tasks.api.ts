import type { CreateTaskInput, Task, UpdateTaskInput } from "@/types";
import { apiClient } from "./client";

export const tasksApi = {
  list: () => apiClient.get<{ tasks: Task[] }>("/tasks").then((r) => r.tasks),
  create: (input: CreateTaskInput) => apiClient.post<{ task: Task }>("/tasks", input).then((r) => r.task),
  update: (id: string, changes: UpdateTaskInput) =>
    apiClient.patch<{ task: Task }>(`/tasks/${id}`, changes).then((r) => r.task),
  remove: (id: string) => apiClient.delete<void>(`/tasks/${id}`),
};
