import pg from "pg";
import { env } from "../config/env.js";

// PostgreSQL DATE columns would otherwise arrive as JavaScript Date objects shifted by the
// server's timezone. Returning the raw "YYYY-MM-DD" string keeps due dates exact.
pg.types.setTypeParser(pg.types.builtins.DATE, (value) => value);

// One shared pool for the whole app. The pool opens connections on demand and reuses them.
export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000, // fail instead of hanging if the database is unreachable
  statement_timeout: 10_000, // stop any single query that runs longer than 10s
});

// An idle connection can fail (e.g. the database restarts). Without this listener Node would crash.
pool.on("error", (error) => {
  console.error("Unexpected PostgreSQL pool error:", error.message);
});

export async function checkDatabaseConnection(): Promise<void> {
  await pool.query("SELECT 1");
}

export async function closePool(): Promise<void> {
  await pool.end();
}
