# How to change or add features

First, find your task in this table, then follow the matching recipe below.

| I want to change... | Edit |
|---|---|
| How a screen looks (spacing, colors, layout) | the component in `client/src/components/` and/or `tailwind.config.ts` / `globals.css` |
| Button or field styling everywhere | `.btn-primary`, `.btn-secondary`, `.input` in `client/src/app/globals.css` |
| Column names, priority labels, colors | `client/src/lib/constants.ts` |
| How the frontend calls the API (headers, base URL, error handling) | `client/src/lib/api/client.ts` |
| What a form accepts (rules and messages) | the Zod schema in `server/src/validators/` |
| A business rule (what is allowed) | the function in `server/src/services/` |
| A SQL query | the function in `server/src/repositories/` |
| The database structure | add a **new** file in `server/migrations/` (never edit an applied one) |
| Cookie lifetime, password length, body size | `server/src/config/constants.ts` |
| An environment variable | `server/src/config/env.ts` + `server/.env.example` |
| Rate limits or CORS or security headers | `server/src/middlewares/rate-limit.ts`, `server/src/app.ts`, `client/next.config.mjs` |
| Error message format | `server/src/middlewares/error-handler.ts` |

## Recipe 1: change an existing rule (example: minimum password of 14 characters)

1. `server/src/config/constants.ts`: change `PASSWORD_MIN_LENGTH` to `14`. The validator reads it.
2. `client/src/lib/constants.ts`: change `PASSWORD_MIN_LENGTH` (only used for the hint text).
3. Update the test in `server/tests/auth.test.ts` that expects "at least 12", then `npm test`.

## Recipe 2: add a field to an existing feature (example: an `archived` flag on tasks)

Follow the request path from the database up to the screen:

1. **Migration**: create `server/migrations/003_add_task_archived.sql`
   ```sql
   ALTER TABLE tasks ADD COLUMN archived BOOLEAN NOT NULL DEFAULT false;
   ```
   Run `npm run migrate`.
2. **Type**: `server/src/types/models.ts`, add `archived: boolean;` to `Task`.
3. **Repository**: `server/src/repositories/task.repository.ts`
   - add `archived` to `TASK_COLUMNS`;
   - add `archived: "archived"` to `UPDATABLE_COLUMNS` (this allow-list is what lets PATCH change it).
4. **Validator**: `server/src/validators/task.validator.ts`, add `archived: z.boolean().optional()`
   to `updateTaskSchema`. (Requests with unknown fields are rejected, so this step is required.)
5. **Service / controller / route**: no change needed: the new field flows through them.
6. **Test**: add a case to `server/tests/tasks.test.ts` (PATCH `{ archived: true }`, then GET), run `npm test`.
7. **Frontend type**: `client/src/types/index.ts`, add `archived: boolean` to `Task` and `"archived"`
   to the `Pick<...>` in `UpdateTaskInput`.
8. **Hook**: `client/src/hooks/useTasks.ts`, add an `archiveTask(id)` like `changeStatus`
   (`tasksApi.update(id, { archived: true })`, then update state).
9. **UI**: add an "Archive" button in `TaskCard.tsx` calling it; hide archived tasks in `TaskBoard.tsx`
   (`tasks.filter((t) => !t.archived)`).

## Recipe 3: add a new resource (example: projects that group tasks)

Backend, create these (copy the matching `task.*` file as a starting point):

1. `migrations/004_create_projects.sql`: the table, with `user_id ... REFERENCES users(id) ON DELETE CASCADE`.
2. `src/types/models.ts`: the `Project` interface.
3. `src/validators/project.validator.ts`: create/update/id schemas.
4. `src/repositories/project.repository.ts`: SQL, **every query filtered by `user_id`**.
5. `src/services/project.service.ts`: rules, `NotFoundError` when no row.
6. `src/controllers/project.controller.ts`: HTTP in/out.
7. `src/routes/project.routes.ts`: `router.use(authenticate)` then the endpoints.
8. `src/routes/index.ts`: `apiRouter.use("/projects", projectRoutes);`
9. `tests/projects.test.ts`: CRUD **and** "another user gets 404" (copy the authorization block from `tasks.test.ts`).

Frontend:

1. `src/types/index.ts`: the `Project` type.
2. `src/lib/api/projects.api.ts` (and export it from `src/lib/api/index.ts`).
3. `src/hooks/useProjects.ts`: state + API calls.
4. `src/components/projects/...`: the UI.
5. `src/app/projects/page.tsx`: the page, and add `"/projects"` to `matcher` in `src/middleware.ts` if it needs sign-in.

## Recipe 4: change how the database is accessed

All SQL is in `server/src/repositories/`, and the connection is created in `server/src/db/pool.ts`.
Services call repository functions and never see SQL, so moving to a different database or adding
caching means rewriting repository files only. If a feature must change several rows together,
wrap the queries in `withTransaction` (`db/transaction.ts`) and use the `client` it gives you for each query.

## Rules that keep the app safe when you add code

- **Never** build SQL with string concatenation of user input. Use `$1, $2` parameters.
- **Every** query on user-owned data must include `AND user_id = $n` with the id from `getUserId(req)`.
- Put new routes behind `authenticate` unless they are deliberately public.
- Validate every body, param and query with a Zod schema via the `validate` middleware.
- Throw `AppError` subclasses from services; never send raw error messages from the database to the client.
