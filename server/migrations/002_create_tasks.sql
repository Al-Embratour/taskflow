-- Tasks always belong to exactly one user. Deleting a user deletes their tasks.
CREATE TABLE tasks (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title       TEXT        NOT NULL,
  description TEXT        NOT NULL DEFAULT '',
  status      TEXT        NOT NULL DEFAULT 'todo',
  priority    TEXT        NOT NULL DEFAULT 'medium',
  due_date    DATE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),

  CONSTRAINT tasks_title_length       CHECK (char_length(title) BETWEEN 1 AND 120),
  CONSTRAINT tasks_description_length CHECK (char_length(description) <= 2000),
  CONSTRAINT tasks_status_valid       CHECK (status IN ('todo', 'in_progress', 'done')),
  CONSTRAINT tasks_priority_valid     CHECK (priority IN ('low', 'medium', 'high'))
);

-- Every task query filters by user_id first, so both indexes start with it.
CREATE INDEX tasks_user_status_idx  ON tasks (user_id, status);
CREATE INDEX tasks_user_created_idx ON tasks (user_id, created_at DESC);
