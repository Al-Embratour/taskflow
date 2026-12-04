# Taskflow

A task manager you can study and extend. Users register, sign in, and manage their own tasks on a
three-column board (To do / In progress / Done).

| Layer | Technology |
|---|---|
| Frontend (`client/`) | Next.js 15, React 19, TypeScript, Tailwind CSS 3 |
| Backend (`server/`) | Node.js, Express 5, TypeScript, Zod 4 |
| Database | PostgreSQL 14+ via the `pg` package (plain SQL, no ORM) |

**Documentation**

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): how the code is organised and how a request flows through it
- [`docs/ADDING_FEATURES.md`](docs/ADDING_FEATURES.md): step-by-step guide to changing or adding features
- [`docs/DEPENDENCIES.md`](docs/DEPENDENCIES.md): why every dependency exists, and the PostCSS/audit decision
- [`docs/SECURITY.md`](docs/SECURITY.md): what is protected, where, and the known limitations
- [`docs/CHANGES.md`](docs/CHANGES.md): everything that changed from the SQLite version, and why

---

## 1. Prerequisites

- **Node.js 22.9 or newer** (LTS recommended) and npm 10+. Check with `node -v`.
- **PostgreSQL 14 or newer** (the schema uses `gen_random_uuid()`, built in since PostgreSQL 13).

## 2. Install and set up PostgreSQL

Pick one:

- **Windows:** download the installer from <https://www.postgresql.org/download/windows/>. Remember the
  password you set for the `postgres` user. Keep the default port `5432`. It installs **SQL Shell (psql)**.
- **macOS:** `brew install postgresql@16 && brew services start postgresql@16`
- **Ubuntu/Debian:** `sudo apt install postgresql` (the service starts automatically)
- **Docker (not tested in this project):**
  `docker run --name taskflow-db -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres:16`

## 3. Create the database

Open a SQL prompt as the PostgreSQL admin user (Windows: *SQL Shell (psql)*; Linux: `sudo -u postgres psql`;
macOS: `psql postgres`) and run:

```sql
CREATE ROLE taskflow LOGIN PASSWORD 'choose-a-strong-password';
CREATE DATABASE taskflow      OWNER taskflow;
CREATE DATABASE taskflow_test OWNER taskflow;   -- used only by the automated tests
```

The connection string you will use is
`postgres://taskflow:choose-a-strong-password@localhost:5432/taskflow`
(if the password has special characters such as `@` or `#`, URL-encode them).

## 4. Configure environment variables

```bash
cd server
cp .env.example .env        # Windows cmd: copy .env.example .env
```

Open `server/.env` and set at least:

| Variable | What to put |
|---|---|
| `DATABASE_URL` | the connection string from step 3 |
| `TEST_DATABASE_URL` | same, but ending in `/taskflow_test` (**the name must end in `_test`**, the tests wipe it) |
| `JWT_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |

All variables are documented in `server/.env.example`. The server validates them at start-up and
refuses to run with a missing, malformed or placeholder value. `.env` is git-ignored; never commit it.

Then the frontend:

```bash
cd ../client
cp .env.example .env.local  # Windows cmd: copy .env.example .env.local
```

`API_URL` defaults to `http://localhost:4000`, which is correct for local development.

## 5. Run the database migrations

Migrations are plain SQL files in `server/migrations/`, applied in order and recorded in a
`schema_migrations` table so each runs once.

```bash
cd server
npm install
npm run migrate          # apply all pending migrations
npm run migrate:status   # list applied / PENDING migrations
```

Running `migrate` again is safe: it reports "Database is up to date".

## 6. Start the backend

```bash
cd server
npm run dev              # http://localhost:4000, restarts on file changes
```

Check it: <http://localhost:4000/health> returns `{"status":"ok","database":"up"}`.

## 7. Start the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev              # http://localhost:3000
```

Open <http://localhost:3000>, create an account (password: 12+ characters) and add tasks.

## 8. Run the tests

```bash
cd server
npm run typecheck        # TypeScript check (backend)
npm test                 # 50 integration tests against the real taskflow_test database

cd ../client
npm run typecheck        # TypeScript check (frontend)
```

The backend tests cover the database connection, migrations, authentication, authorization (users
cannot touch each other's tasks), task CRUD, validation, SQL-injection attempts, CSRF, CORS,
security headers, error leakage and rate limiting. They need PostgreSQL running and
`TEST_DATABASE_URL` set. The frontend has no automated UI tests.

## 9. Production builds

```bash
cd server
npm run build            # compiles TypeScript to server/dist
npm run migrate:prod     # applies migrations using the compiled code
npm start                # node dist/server.js

cd ../client
npm run build            # Next.js reads API_URL at BUILD time
npm start                # http://localhost:3000
```

Production checklist:

- Set `NODE_ENV=production` on the **API** (this turns on `Secure` cookies and stricter checks).
- Serve the site over **HTTPS**. Secure cookies are not sent over plain HTTP.
- Set real values in your host's environment settings rather than a `.env` file.
- Set `CLIENT_ORIGIN` to the public URL of the frontend, and `API_URL` (before `npm run build`) to
  where the API is reachable from the frontend server. The API does not need to be public.
- If your database provider requires TLS, add `?sslmode=require` to `DATABASE_URL`.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Invalid environment configuration` on start | Read the listed variable names; fix `server/.env` |
| `Cannot connect to PostgreSQL` | Is the service running? Check host, port, user, password, database name |
| `password authentication failed` | Wrong password in `DATABASE_URL` (URL-encode special characters) |
| `Refusing to run tests: database ... must end with "_test"` | Fix `TEST_DATABASE_URL` |
| Login works but you are bounced back to `/login` over HTTP in production | Production cookies are `Secure`; use HTTPS |
| `/api/...` returns 404 from Next.js | Backend not running, or `API_URL` was wrong when `client` was built |
