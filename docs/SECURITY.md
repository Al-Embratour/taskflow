# Security review

What is protected, where it is implemented, and how it was checked. "Test" means an automated test in
`server/tests/` that passed against a real PostgreSQL database. I also broke two guarantees on purpose
(removed the `user_id` filter; disabled the CSRF check) and confirmed the tests fail when they should.

| Protection | Where | Checked by |
|---|---|---|
| Passwords hashed with bcrypt (cost 12; min 4 in tests, production refuses < 10) | `services/auth.service.ts`, `config/env.ts` | test: stored hash starts with `$2`, never equals the password |
| bcrypt 72-byte limit enforced instead of silently truncating | `validators/auth.validator.ts` | test: 80-byte password rejected |
| Same error and timing for unknown email vs wrong password | `services/auth.service.ts` (dummy hash) | test: identical 401 message. Timing was not measured |
| JWT: HS256 only, issuer checked, 8 h expiry | `utils/token.ts` | tests: expired, tampered, wrong secret, wrong issuer, `alg: none` all 401 |
| Cookie `HttpOnly`, `SameSite=Strict`, `Secure` in production | `utils/cookies.ts` | tests: flags present; `secure` true when production |
| CSRF: SameSite + required header + Origin check | `middlewares/csrf.ts` | tests: no header → 403, foreign Origin → 403 |
| CORS limited to one origin | `app.ts` | test: evil origin gets no allow header |
| Helmet headers, no `X-Powered-By` | `app.ts` | test |
| Rate limiting (global; login/register 10 per 15 min) | `middlewares/rate-limit.ts` | test: 4th attempt → 429 |
| Input validation with Zod; unknown fields rejected | `validators/`, `middlewares/validate.ts` | tests: bad input → 400 with field messages; `userId` injection → 400 |
| SQL injection | parameterised queries in `repositories/` | tests: hostile title stored literally, tables intact, injection in id/filter → 400 |
| Users cannot read or change others' tasks | every task query has `AND user_id`; user id only from the verified token | tests: other user gets 404 on get/patch/delete, list is empty, data unchanged |
| Central error handling, no leakage | `middlewares/error-handler.ts` | test: secret text in a thrown error never reaches the response |
| Body size cap (10 kB) | `config/constants.ts` | test: oversized body → 413 |
| Environment validated, secrets never printed, weak/placeholder `JWT_SECRET` rejected | `config/env.ts` | run manually: bad config exits with variable names only |
| Database constraints as a last line of defence (unique lowercase email, CHECKs, FK cascade) | `migrations/` | tests: constraints reject bad rows |
| Frontend headers: CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy | `client/next.config.mjs` | checked on the running build with curl |

## Known limitations (read these)

1. **No server-side logout / token revocation.** Logout deletes the cookie, but a copied token stays valid until it
   expires (8 hours). Fix when needed: a `token_version` column checked on each request, or short-lived tokens with refresh tokens.
2. **Account enumeration at sign-up.** Registering an existing email returns 409, which reveals that the email exists.
   Fully fixing it needs an email-verification flow.
3. **No per-account lockout**, only per-IP rate limits. The limiter's counters live in memory, so with more than one
   server instance each has its own count. Use a shared store (for example Redis) when you scale out.
4. **CSP allows `'unsafe-inline'` scripts**, because Next.js inlines small scripts and nonce-based CSP is not set up.
   This weakens XSS protection somewhat. React escapes output by default and the app renders no raw HTML.
5. **`SameSite=Strict`** means a logged-in user who arrives by clicking a link from another site is shown the login
   page on that first navigation. Switch to `lax` in `utils/cookies.ts` if that matters (the CSRF header check still applies).
6. **The Next.js middleware only checks that a cookie exists.** It is a redirect convenience; the API verifies the token.
7. **Rotating `JWT_SECRET` signs everyone out.**
8. **A valid token for a deleted account** is rejected by `/api/auth/me`, but task writes for that user would fail
   at the foreign key (an error response), not be silently accepted.
9. **HTTPS is your responsibility.** `Secure` cookies and HSTS only work over HTTPS. For a remote database add TLS
   (`?sslmode=require`).
10. **Dependency state is a snapshot.** `npm audit` was clean on 27 Nov 2026; run it regularly. The PostCSS override is
    explained in `DEPENDENCIES.md`.
11. **Not covered:** a penetration test, automated frontend/UI tests, and a real-browser run of the UI (see `CHANGES.md`).
