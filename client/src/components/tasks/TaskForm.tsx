"use client";

import type { FormEvent } from "react";
import { PRIORITY_OPTIONS } from "@/lib/constants";
import type { CreateTaskInput, TaskPriority } from "@/types";

interface TaskFormProps {
  onAdd: (input: CreateTaskInput) => Promise<boolean>; // resolves true when the task was saved
  fieldErrors: Record<string, string>;
}

export default function TaskForm({ onAdd, fieldErrors }: TaskFormProps) {
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const saved = await onAdd({
      title: String(data.get("title") ?? ""),
      description: String(data.get("description") ?? ""),
      priority: String(data.get("priority")) as TaskPriority,
      dueDate: String(data.get("dueDate") ?? ""),
    });
    if (saved) form.reset();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-start gap-3 rounded-lg border border-line bg-white p-4">
      <div className="min-w-[14rem] flex-1">
        <label htmlFor="title" className="sr-only">Task title</label>
        <input id="title" name="title" required maxLength={120} placeholder="What needs doing?"
          aria-invalid={!!fieldErrors.title} className="input w-full" />
        {fieldErrors.title && <p role="alert" className="mt-1 text-sm text-danger">{fieldErrors.title}</p>}
      </div>

      <div className="min-w-[14rem] flex-1">
        <label htmlFor="description" className="sr-only">
          Task description
        </label>

        <textarea
          id="description"
          name="description"
          maxLength={2000}
          placeholder="Description..."
          aria-invalid={!!fieldErrors.description}
          className="input w-full"
        />

        {fieldErrors.description && (
          <p role="alert" className="mt-1 text-sm text-danger">
            {fieldErrors.description}
          </p>
        )}
      </div>

      <label htmlFor="priority" className="sr-only">Priority</label>
      <select id="priority" name="priority" defaultValue="medium" className="input">
        {PRIORITY_OPTIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
      </select>

      <div>
        <label htmlFor="dueDate" className="sr-only">Due date</label>
        <input id="dueDate" name="dueDate" type="date" required aria-invalid={!!fieldErrors.dueDate} className="input" />
        {fieldErrors.dueDate && <p role="alert" className="mt-1 text-sm text-danger">{fieldErrors.dueDate}</p>}
      </div>

      <button className="btn-primary">Add task</button>
    </form>
  );
}
