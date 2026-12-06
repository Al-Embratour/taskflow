
import { PRIORITY_OPTIONS, TASK_COLUMNS } from "@/lib/constants";
import type {
  Task,
  TaskStatus,
  TaskPriority,
  UpdateTaskInput,
} from "@/types";
import { useState } from "react";

interface TaskCardProps {
  task: Task;
  onStatusChange: (id: string, status: TaskStatus) => void;
  onEdit: (id: string, changes: UpdateTaskInput) => Promise<boolean>;
  onDelete: (task: Task) => void;
  actionLayout?: "horizontal" | "vertical";
}

export default function TaskCard({
  task,
  onStatusChange,
  onEdit,
  onDelete,
  actionLayout = "horizontal",
}: TaskCardProps) {
  const priority = PRIORITY_OPTIONS.find(
    (p) => p.value === task.priority
  );

  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description);
  const [priorityValue, setPriorityValue] = useState<TaskPriority>(
    task.priority
  );
  const [statusValue, setStatusValue] = useState<TaskStatus>(
    task.status
  );
  const [dueDate, setDueDate] = useState(task.dueDate ?? "");
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    setIsSaving(true);

    try {
      const saved = await onEdit(task.id, {
        title,
        description,
        priority: priorityValue,
        status: statusValue,
        dueDate: dueDate || null,
      });

      if (saved) {
        setIsEditing(false);
      }
    } finally {
      setIsSaving(false);
    }
  }

  function resetForm() {
    setTitle(task.title);
    setDescription(task.description);
    setPriorityValue(task.priority);
    setStatusValue(task.status);
    setDueDate(task.dueDate ?? "");
  }

  return (
    <li
      className={`rounded-lg border border-l-4 border-line bg-white p-3 ${
        priority?.edgeClass ?? ""
      }`}
    >
      <p
        className={`break-words font-medium ${
          task.status === "done"
            ? "text-slate line-through"
            : ""
        }`}
      >
        {task.title}
      </p>

      {task.description && (
        <p className="mt-2 break-words whitespace-pre-wrap text-sm text-slate-600">
          {task.description}
        </p>
      )}

      <p className="mt-1 text-xs text-slate">
        {task.priority} priority
        {task.dueDate ? ` · due ${task.dueDate}` : ""}
      </p>

      <div
        className={`mt-3 ${
          actionLayout === "vertical"
            ? "flex flex-col gap-2"
            : "flex items-center justify-between gap-2"
        }`}
      >
        <label
          className="sr-only"
          htmlFor={`status-${task.id}`}
        >
          Status for {task.title}
        </label>

        <select
          id={`status-${task.id}`}
          value={task.status}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) =>
            onStatusChange(
              task.id,
              e.target.value as TaskStatus
            )
          }
          className={`input px-2 py-1 text-sm ${
            actionLayout === "vertical" ? "w-full" : ""
          }`}
        >
          {TASK_COLUMNS.map((c) => (
            <option key={c.status} value={c.status}>
              {c.label}
            </option>
          ))}
        </select>

        <div
          className={
            actionLayout === "vertical"
              ? "flex flex-col gap-1"
              : "flex items-center gap-1"
          }
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              resetForm();
              setIsEditing(true);
            }}
            aria-pressed={isEditing}
            className="rounded-md px-2 py-1 text-sm font-medium text-blue-600 hover:bg-blue-50"
          >
            Edit
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task);
            }}
            aria-label={`Delete ${task.title}`}
            className="rounded-md px-2 py-1 text-sm font-medium text-danger hover:bg-danger/10"
          >
            Delete
          </button>
        </div>
      </div>

      {isEditing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`edit-title-${task.id}`}
            className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
          >
            <h2
              id={`edit-title-${task.id}`}
              className="mb-5 text-xl font-bold"
            >
              Edit Task
            </h2>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor={`edit-task-title-${task.id}`}
                  className="mb-1 block text-sm font-medium"
                >
                  Title
                </label>

                <input
                  id={`edit-task-title-${task.id}`}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={120}
                  required
                  className="input w-full"
                />
              </div>

              <div>
                <label
                  htmlFor={`edit-task-description-${task.id}`}
                  className="mb-1 block text-sm font-medium"
                >
                  Description
                </label>

                <textarea
                  id={`edit-task-description-${task.id}`}
                  value={description}
                  onChange={(e) =>
                    setDescription(e.target.value)
                  }
                  maxLength={2000}
                  className="input w-full"
                  rows={4}
                />
              </div>

              <div>
                <label
                  htmlFor={`edit-task-priority-${task.id}`}
                  className="mb-1 block text-sm font-medium"
                >
                  Priority
                </label>

                <select
                  id={`edit-task-priority-${task.id}`}
                  value={priorityValue}
                  onChange={(e) =>
                    setPriorityValue(
                      e.target.value as TaskPriority
                    )
                  }
                  className="input w-full"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`edit-task-status-${task.id}`}
                  className="mb-1 block text-sm font-medium"
                >
                  Status
                </label>

                <select
                  id={`edit-task-status-${task.id}`}
                  value={statusValue}
                  onChange={(e) =>
                    setStatusValue(
                      e.target.value as TaskStatus
                    )
                  }
                  className="input w-full"
                >
                  {TASK_COLUMNS.map((c) => (
                    <option key={c.status} value={c.status}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor={`edit-task-date-${task.id}`}
                  className="mb-1 block text-sm font-medium"
                >
                  Due Date
                </label>

                <input
                  id={`edit-task-date-${task.id}`}
                  type="date"
                  value={dueDate}
                  onChange={(e) =>
                    setDueDate(e.target.value)
                  }
                  className="input w-full"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setIsEditing(false);
                }}
                disabled={isSaving}
                className="btn-secondary px-2"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleSave()}
                disabled={isSaving || !title.trim()}
                className="btn-primary"
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </li>
  );
}