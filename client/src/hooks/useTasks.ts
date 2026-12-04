"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ApiError, tasksApi } from "@/lib/api";
import type { CreateTaskInput, Task, TaskStatus, UpdateTaskInput } from "@/types";

/** Owns the task list: loading it, changing it, and the error to show. Components just render. */
export function useTasks() {
  const router = useRouter();
  const [tasks, setTasks] = useState<Task[] | null>(null); // null = still loading
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  /** Runs an action; on failure shows the error (or redirects to sign-in if the session expired). */
  const attempt = useCallback(
    async (action: () => Promise<void>): Promise<boolean> => {
      setError(null);
      setFieldErrors({});
      try {
        await action();
        return true;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) router.replace("/login");
        else if (err instanceof ApiError) {
          setError(err.message);
          setFieldErrors(err.fields);
        } else setError("Something went wrong. Please try again.");
        return false;
      }
    },
    [router],
  );

  useEffect(() => {
    void attempt(async () => setTasks(await tasksApi.list()));
  }, [attempt]);

  const addTask = (input: CreateTaskInput) =>
    attempt(async () => {
      const task = await tasksApi.create(input);
      setTasks((current) => [task, ...(current ?? [])]);
    });

  const changeStatus = (id: string, status: TaskStatus) =>
    attempt(async () => {
      const updated = await tasksApi.update(id, { status });
      setTasks((current) => current?.map((t) => (t.id === id ? updated : t)) ?? null);
    });

  const updateTask = (id: string, changes: UpdateTaskInput) =>
    attempt(async () => {
      const updated = await tasksApi.update(id, changes);
      setTasks((current) =>
        current?.map((t) => (t.id === id ? updated : t)) ?? null
      );
    });

  const removeTask = (id: string) =>
    attempt(async () => {
      await tasksApi.remove(id);
      setTasks((current) => current?.filter((t) => t.id !== id) ?? null);
    });

  return { tasks, error, fieldErrors, addTask, changeStatus, updateTask, removeTask };
}
