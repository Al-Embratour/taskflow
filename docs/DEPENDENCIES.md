# Dependencies

Goal: the smallest set that does the job. Every package below has a stated purpose. Versions are the ones
installed and tested (see the `package-lock.json` files). Check date: 27 November 2026.

## Backend: runtime (9)

| Package | Version | Why it is needed |
|---|---|---|
| `express` | 5.3.0 | The HTTP framework. **Version 5** (was 4) because it forwards errors from `async` handlers to the error handler automatically, so no wrapper helper is needed in every route. |
| `pg` | 8.23.1 | PostgreSQL driver and connection pool (required by the project brief). |
| `zod` | 4.6.7 | One validation library for request bodies, params, queries **and** environment variables. |
| `bcryptjs` | 3.0.3 | Password hashing. Pure JavaScript, so it installs on any OS without a C compiler. Trade-off: slower than the native `bcrypt` package, which matters only at high login volume. v3 bundles its own TypeScript types. |
| `jsonwebtoken` | 9.0.3 | Signs and verifies login tokens. Verification is pinned to HS256 and the issuer. |
| `helmet` | 8.3.0 | Sets protective HTTP headers (nosniff, CSP, HSTS, ...). |
| `cors` | 2.8.6 | Correct CORS and preflight handling for the one allowed origin. Hand-written CORS is easy to get subtly wrong. |
| `express-rate-limit` | 8.7.5 | Per-IP rate limiting (global and stricter for login/register). |
| `cookie-parser` | 1.4.7 | Express does not read cookies on its own; this exposes `req.cookies` (the login token). |

## Backend: development only (8)

`typescript`, `tsx` (runs TypeScript directly for `dev`, `migrate` and `test`, with watch mode),
`@types/node`, `@types/express`, `@types/pg`, `@types/cors`, `@types/cookie-parser`, `@types/jsonwebtoken`.
Nothing here ships to production; `npm run build` compiles to plain JavaScript.

## Frontend: runtime (3)

| Package | Version | Why |
|---|---|---|
| `next` | 15.5.29 | The framework (routing, build, proxy to the API). |
| `react`, `react-dom` | 19.x | UI library required by Next.js. |

## Frontend: development only (7)

`typescript`, `@types/node`, `@types/react`, `@types/react-dom`, and the CSS toolchain:
`tailwindcss` 3.4.19, `postcss` 8.5.33, `autoprefixer` 10.7.0.

### Do we need PostCSS and Autoprefixer? (measured, not assumed)

- **Tailwind CSS 3 is a PostCSS plugin.** It cannot run without PostCSS, so `postcss` + `tailwindcss` are required.
- `postcss` is also declared **directly** on purpose: it is what the override below points at.
- **Autoprefixer:** I built the frontend twice, with and without it, and diffed the CSS. It adds exactly three
  rules (about 130 bytes): `-o-tab-size` (obsolete Opera), an old-Safari `-webkit-text-decoration`, and
  `::-moz-placeholder` (Firefox older than 51). Modern browsers do not need any of them.
  **Decision: kept**, because it is part of Tailwind 3's official setup, costs nothing at runtime (build-time
  only), and a custom `postcss.config.mjs` disables Next.js's own prefixing. It is safe to remove if you want one
  fewer package: delete it from `package.json` and from `postcss.config.mjs`.
- Tailwind 4 would remove the need for both Autoprefixer and a direct PostCSS dependency, but it is a major
  upgrade with a different configuration style, so it was not done here.

### The `npm audit` finding and how it was resolved

**Problem (reproduced):** with Next.js 15.5.29 (the final release of the 15.x line) `npm audit` reports
1 high + 1 moderate finding, all in `postcss` **<= 8.5.22**: stylesheet-stringify XSS and several
source-map path-disclosure advisories. Next 15.5.29 pins its own nested copy, `postcss@8.4.31`. The only
fix `npm audit` offers is `next@16.4.6`, a major upgrade.

**Fix applied:** an npm override that makes Next use the same patched PostCSS as the rest of the project:

```json
"devDependencies": { "postcss": "^8.5.33" },
"overrides": { "next": { "postcss": "$postcss" } }
```

`$postcss` means "use whatever version my own `postcss` dependency resolves to", so there is no second,
hard-coded version to drift out of sync. I cannot see your local `node_modules`, so I cannot say exactly why your
attempt showed `invalid`; the likely cause is a hard-coded override version clashing with Next's exact pin, or a
stale `node_modules`/lockfile. Delete `node_modules` and `package-lock.json` and reinstall after changing overrides.

**Verified:** `npm ls` shows `next@15.5.29 overridden` with a single deduped `postcss@8.5.33`; `npm ci` succeeds;
`npm audit` reports 0 vulnerabilities; `next build` succeeds and the app runs.

**Caveat, stated plainly:** this overrides a version Next.js pinned, so it is a supported-by-npm but
not Next-team-tested combination. In practice the build and the running app work. Also, Next 15.x is no longer
receiving new releases (15.5.29 is the last), so security fixes for Next itself will land in 16.x. Plan to
upgrade to Next 16 when convenient. Based on Next's published migration notes (not tested in this project), expect:
Node 20.9+, `middleware.ts` renamed to `proxy.ts`, and Turbopack as the default bundler. I did not change the
major version because your brief specifies Next.js 15.

## Removed

| Package | Reason |
|---|---|
| `better-sqlite3`, `@types/better-sqlite3` | SQLite replaced by PostgreSQL. Verified unused before removal (no imports remain). |
| `@types/bcryptjs` | `bcryptjs` 3 ships its own types. |

## Deliberately NOT added

| Not added | Why |
|---|---|
| ORM (Prisma, Drizzle) | You asked to learn SQL directly; the repository layer keeps queries readable. |
| Migration tool (node-pg-migrate, ...) | `db/migrate.ts` is ~100 lines of plain, readable code. Trade-off: forward-only (no automatic "down"), no advanced features. |
| `dotenv` | Node 22 loads `.env` natively via `--env-file-if-exists`. |
| `supertest`, `jest`, `vitest` | Node's built-in `node:test` and `fetch` cover the integration tests. |
| `nodemon` | `tsx watch` restarts on change. |
| `uuid` | PostgreSQL generates ids with `gen_random_uuid()`. |
| `axios`, `swr`, `react-query`, `zod` on the client | One small `fetch` wrapper and one hook cover the app; the server is the source of truth for validation. |
| ESLint / Prettier | Not added to keep the toolchain small; TypeScript `strict` mode catches the main errors. Reasonable to add later. |
