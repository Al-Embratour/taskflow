"use client";

import ErrorAlert from "@/components/ui/ErrorAlert";
import { useTasks } from "@/hooks/useTasks";
import { TASK_COLUMNS } from "@/lib/constants";
import type { Task } from "@/types";
import TaskCard from "./TaskCard";
import TaskForm from "./TaskForm";

/** The signed-in screen: header, "add task" form and the three status columns. */
export default function TaskBoard() {
  const { tasks, error, fieldErrors, addTask, changeStatus, updateTask, removeTask } = useTasks();

  function confirmDelete(task: Task) {
    if (confirm(`Delete “${task.title}”? This can't be undone.`)) void removeTask(task.id);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">

      <div className="mt-6 space-y-4">
        <TaskForm onAdd={addTask} fieldErrors={fieldErrors} />
        <ErrorAlert message={error} />
      </div>

      {tasks === null ? (
        <p className="mt-10 text-slate">Loading your tasks…</p>
      ) : (
        <div className="mt-6 grid gap-5 md:grid-cols-3">
          {TASK_COLUMNS.map((column) => {
            const columnTasks = tasks.filter((t) => t.status === column.status);
            return (
              <section key={column.status} aria-labelledby={`column-${column.status}`}>
                <div className={`h-1 rounded-full ${column.barClass}`} />
                <h2 id={`column-${column.status}`} className="mt-2 flex items-baseline justify-between font-semibold">
                  {column.label}
                  <span className="text-sm font-normal text-slate">{columnTasks.length}</span>
                </h2>
                <ul className="mt-3 space-y-3">
                  {columnTasks.length === 0 && (
                    <li className="rounded-lg border border-dashed border-line px-3 py-6 text-center text-sm text-slate">
                      {column.emptyText}
                    </li>
                  )}
                  {columnTasks.map((task) => (
                    <TaskCard key={task.id} task={task} onStatusChange={changeStatus} onEdit={updateTask} onDelete={confirmDelete} />
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
