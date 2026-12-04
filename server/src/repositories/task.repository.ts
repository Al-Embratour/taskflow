import { pool } from "../db/pool.js";
import type { CreateTaskInput, UpdateTaskInput } from "../validators/task.validator.js";
import type { Task, TaskStatus } from "../types/models.js";

// All SQL that touches the `tasks` table lives in this file.
//
// SECURITY RULE: every query below filters by user_id. That is what stops one user from
// reading or changing another user's tasks. Keep it in any query you add.

// Database columns are snake_case; we rename them to camelCase for the rest of the app.
const TASK_COLUMNS = `
  id, title, description, status, priority,
  due_date   AS "dueDate",
  created_at AS "createdAt",
  updated_at AS "updatedAt"`;

// The only columns an update may touch. Column names come from this list, never from user input.
const UPDATABLE_COLUMNS = {
  title: "title",
  description: "description",
  status: "status",
  priority: "priority",
  dueDate: "due_date",
} as const;

export const taskRepository = {
  async list(userId: string, status?: TaskStatus): Promise<Task[]> {
    const { rows } = await pool.query<Task>(
      `SELECT ${TASK_COLUMNS}
         FROM tasks
        WHERE user_id = $1
          AND ($2::text IS NULL OR status = $2)
        ORDER BY created_at DESC, id DESC`,
      [userId, status ?? null],
    );
    return rows;
  },

  async findById(userId: string, id: string): Promise<Task | null> {
    const { rows } = await pool.query<Task>(
      `SELECT ${TASK_COLUMNS} FROM tasks WHERE id = $1 AND user_id = $2`,
      [id, userId],
    );
    return rows[0] ?? null;
  },

  async create(userId: string, input: CreateTaskInput): Promise<Task> {
    const { rows } = await pool.query<Task>(
      `INSERT INTO tasks (user_id, title, description, status, priority, due_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${TASK_COLUMNS}`,
      [userId, input.title, input.description, input.status, input.priority, input.dueDate],
    );
    return rows[0] as Task;
  },

  /** Updates only the fields present in `changes`. Returns null if the task is not this user's. */
  async update(userId: string, id: string, changes: UpdateTaskInput): Promise<Task | null> {
    const assignments: string[] = [];
    const values: unknown[] = [];

    for (const [field, column] of Object.entries(UPDATABLE_COLUMNS) as [keyof UpdateTaskInput, string][]) {
      const value = changes[field];
      if (value === undefined) continue; // not sent, leave unchanged (null IS a real value: clears dueDate)
      values.push(value);
      assignments.push(`${column} = $${values.length}`);
    }
    if (assignments.length === 0) return this.findById(userId, id);

    values.push(id, userId);
    const { rows } = await pool.query<Task>(
      `UPDATE tasks
          SET ${assignments.join(", ")}, updated_at = now()
        WHERE id = $${values.length - 1} AND user_id = $${values.length}
        RETURNING ${TASK_COLUMNS}`,
      values,
    );
    return rows[0] ?? null;
  },

  /** Returns true if a task was deleted. */
  async remove(userId: string, id: string): Promise<boolean> {
    const result = await pool.query(`DELETE FROM tasks WHERE id = $1 AND user_id = $2`, [id, userId]);
    return (result.rowCount ?? 0) > 0;
  },
};
