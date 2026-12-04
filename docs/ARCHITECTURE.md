# Architecture guide

Taskflow is two independent programs that talk over HTTP:

```
Browser ──► Next.js (client, :3000) ──proxy /api/*──► Express (server, :4000) ──SQL──► PostgreSQL
```

The browser only ever talks to Next.js. Next.js serves the pages and forwards anything under
`/api/` to Express (`rewrites` in `client/next.config.mjs`). Because everything shares one origin,
the login cookie can be `SameSite=Strict` and the API never has to be exposed publicly.

## Project structure

```
taskflow/
├── README.md                  setup and run instructions
├── docs/                      the documentation you are reading
├── client/                    FRONTEND (Next.js)
│   ├── next.config.mjs        /api proxy + security headers (CSP, HSTS, ...)
│   ├── tailwind.config.ts     design tokens (colors, font)
│   ├── postcss.config.mjs     Tailwind + Autoprefixer plug-ins
│   └── src/
│       ├── app/               pages and layout (routing lives in folder names)
│       ├── components/        UI pieces, grouped by feature (auth/, tasks/, ui/)
│       ├── hooks/             state + API calls, no markup (useTasks, useCurrentUser)
│       ├── lib/api/           the ONLY code that calls fetch
│       ├── lib/constants.ts   labels, colors, fixed values
│       ├── types/             TypeScript shapes of API data
│       └── middleware.ts      redirects visitors without a login cookie
└── server/                    BACKEND (Express)
    ├── migrations/            numbered .sql files = the database schema history
    ├── tests/                 integration tests (real PostgreSQL)
    └── src/
        ├── server.ts          entry point: connect, listen, shut down cleanly
        ├── app.ts             builds the Express app (middleware order matters)
        ├── routes/            URL + method → middlewares → controller
        ├── controllers/       read request, call a service, send response
        ├── services/          business logic and rules
        ├── repositories/      ALL SQL lives here
        ├── validators/        Zod schemas: what valid input looks like
        ├── middlewares/       authenticate, csrf, validate, rate-limit, error-handler
        ├── db/                pool.ts, transaction.ts, migrate.ts, migrate-cli.ts
        ├── config/            env.ts (validated env vars), constants.ts
        ├── errors/            AppError, NotFoundError, ...
        ├── types/             domain types (User, Task)
        └── utils/             token.ts (JWT), cookies.ts
```

## Backend layers: who does what

```
 routes ──► middlewares ──► controller ──► service ──► repository ──► PostgreSQL
 (where)    (checks)        (HTTP in/out)  (rules)     (SQL)
```

| Layer | Responsibility | Must NOT |
|---|---|---|
| **Route** (`routes/*.routes.ts`) | Declares `METHOD /path` and which middlewares and controller run | contain logic |
| **Middleware** (`middlewares/`) | Cross-cutting checks: signed in? valid input? allowed origin? too many requests? | touch the database (except via services) |
| **Controller** (`controllers/`) | Pull data out of the request, call one service, choose the status code and JSON | contain business rules or SQL |
| **Service** (`services/`) | Business rules: hash passwords, "login fails the same way for unknown email", "someone else's task is 'not found'" | know about `req`/`res` or write SQL |
| **Repository** (`repositories/`) | The only place with SQL. Takes plain values, returns plain objects | decide business rules |
| **Validator** (`validators/`) | Zod schemas describing valid bodies, params and queries | run queries |

Why it matters: to change the database you edit repositories; to change a rule you edit a service;
to change what input is accepted you edit a validator; the others stay untouched.

### How a request flows: `PATCH /api/tasks/:id` with `{ "status": "done" }`

1. **Browser:** the user changes the select on a card. `TaskCard` calls `onStatusChange`.
2. **Hook:** `useTasks.changeStatus` runs `tasksApi.update(id, { status })` inside `attempt()`
   (which handles errors and the expired-session redirect).
3. **API layer:** `lib/api/tasks.api.ts` → `lib/api/client.ts` sends
   `fetch("/api/tasks/<id>", { method: "PATCH", credentials: "same-origin", headers: { "X-Requested-With": ... } })`.
   The browser attaches the HttpOnly login cookie automatically.
4. **Next.js** proxies the request to `http://localhost:4000/api/tasks/<id>`.
5. **Express** (`app.ts`) runs, in order: Helmet → CORS → global rate limit → JSON body parser
   (10 kB cap) → cookie parser → **CSRF guard** → `/api` router.
6. **Route** (`task.routes.ts`): `authenticate` (verifies the JWT in the cookie, sets `req.userId`),
   then `validate({ params, body })` (Zod checks the id is a UUID and the body is valid).
7. **Controller** (`task.controller.ts → update`): reads `id`, the body and `getUserId(req)`; calls the service.
8. **Service** (`task.service.ts → update`): calls the repository; if no row came back it throws
   `NotFoundError`.
9. **Repository** (`task.repository.ts → update`): builds
   `UPDATE tasks SET status = $1, updated_at = now() WHERE id = $2 AND user_id = $3 RETURNING ...`
   and runs it through the pool with the values as parameters.
10. **Response:** the controller sends `{ "task": { ... } }`. If anything threw, the **error handler**
    turns it into `{ "error": "..." }` with the right status code.
11. **Back in the browser:** `useTasks` replaces the task in state, React re-renders the board.

## How PostgreSQL is accessed

- `db/pool.ts` creates one shared `pg.Pool` (max connections, connect timeout, 10 s statement
  timeout). Repositories call `pool.query(sql, [values])`: the pool borrows a connection, runs
  the query, and returns it.
- **All values are passed as `$1, $2, ...` parameters.** PostgreSQL receives the SQL text and the
  values separately, so input can never be interpreted as SQL. The only text interpolated into
  SQL is a fixed column list and, in `taskRepository.update`, column names chosen from an
  allow-list in the code, never from the request.
- `db/transaction.ts → withTransaction(fn)` runs several statements as one all-or-nothing unit
  (`BEGIN` / `COMMIT` / `ROLLBACK`). The migration runner uses it so a failing migration leaves
  no half-applied schema. The app's current queries are each a single atomic statement, so they
  do not need one; use `withTransaction` when a feature must change several rows together.
- **Migrations** (`db/migrate.ts`): reads `migrations/NNN_name.sql` in order, runs each pending one
  in a transaction, records it with a SHA-256 checksum in `schema_migrations`, holds a PostgreSQL
  advisory lock so two processes cannot migrate at once, and refuses to continue if an applied file
  was edited. Migrations are forward-only: to change the schema, add a new numbered file.
- `pg` returns `DATE` columns as exact `"YYYY-MM-DD"` strings (a type parser in `pool.ts`), so due
  dates do not shift with timezones. SQL column names are aliased to camelCase in the repositories.

## Authentication and authorization

**Registration** (`POST /api/auth/register`): validator checks email and password (12+ chars, max 72
bytes because bcrypt ignores the rest) → `authService.register` hashes the password with bcrypt
→ `userRepository.create` inserts → a JWT (`sub` = user id, 8 h expiry, HS256, issuer `taskflow`) is
signed → the controller sets it in a cookie that is `HttpOnly`, `SameSite=Strict` and `Secure` in
production. The browser JavaScript never sees the token.

**Login:** the service always runs a bcrypt comparison (against a dummy hash if the email is
unknown) and returns the same message for "no such user" and "wrong password".

**Each protected request:** `authenticate` reads the cookie and verifies signature, algorithm
(HS256 only), issuer and expiry. If valid, `req.userId` is set; otherwise 401 and the cookie is cleared.

**Authorization (who may touch what):** the user id comes **only** from the verified token, never from
the request body or URL. The task schemas are `strictObject`, so a body containing `userId` is
rejected. The service passes the id to the repository, and every task query includes
`AND user_id = $n`. Someone else's task simply returns nothing → **404, not 403**, so existence is not
revealed. The database adds a foreign key and `ON DELETE CASCADE`.

**CSRF:** the cookie is `SameSite=Strict`; additionally every `POST/PATCH/DELETE` must carry
`X-Requested-With`, and a present `Origin` header must equal `CLIENT_ORIGIN` (`middlewares/csrf.ts`).

**Frontend gate:** `client/src/middleware.ts` redirects visitors with no cookie to `/login`. It only
checks that a cookie *exists*. It is a convenience, not security; the API is the real gate.

## Errors

Services throw `AppError` subclasses (`NotFoundError`, `ConflictError`, `UnauthorizedError`); Zod
throws `ZodError`. `middlewares/error-handler.ts` is the single place that converts them to
`{ "error": string, "fields"?: { name: string } }`. Anything unexpected is logged on the server and
the client receives only `"Something went wrong on our side"`: no stack traces, SQL or paths.

## Frontend layers

| Piece | Responsibility |
|---|---|
| `app/**/page.tsx` | Thin pages that render one component each |
| `components/` | Markup and styling only. Receive data and callbacks as props |
| `hooks/` | State and the sequence "call API → update state → show error" |
| `lib/api/client.ts` | One `request()` function: URL prefix, headers, JSON, cookies, `ApiError` |
| `lib/api/*.api.ts` | One function per endpoint, returning typed data |
| `lib/constants.ts` | Column labels, priority colors, cookie name, password length |
| `types/index.ts` | Shapes of API data (mirror the backend types) |
| `globals.css` | `.input`, `.btn-primary`, `.btn-secondary` shared styles |

Rule of thumb: **components never call `fetch`**; **hooks never contain markup**.
