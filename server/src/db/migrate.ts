import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { pool } from "./pool.js";
import { withTransaction } from "./transaction.js";

// A small, forward-only migration runner. Migrations are plain .sql files in server/migrations,
// applied in filename order. Each one runs inside a transaction and is recorded in the
// `schema_migrations` table, so it only ever runs once.

const MIGRATIONS_DIR = fileURLToPath(new URL("../../migrations/", import.meta.url));
const FILE_NAME_PATTERN = /^\d{3}_[a-z0-9_]+\.sql$/;
const MIGRATION_LOCK_ID = 7_274_001; // arbitrary number; stops two runners migrating at once

interface MigrationFile {
  name: string;
  sql: string;
  checksum: string;
}

export interface MigrationStatus {
  name: string;
  applied: boolean;
}

async function readMigrationFiles(): Promise<MigrationFile[]> {
  const names = (await readdir(MIGRATIONS_DIR)).filter((name) => name.endsWith(".sql")).sort();
  const files: MigrationFile[] = [];
  for (const name of names) {
    if (!FILE_NAME_PATTERN.test(name)) {
      throw new Error(`Migration "${name}" must be named like 003_add_something.sql`);
    }
    const sql = await readFile(`${MIGRATIONS_DIR}${name}`, "utf8");
    files.push({ name, sql, checksum: createHash("sha256").update(sql).digest("hex") });
  }
  return files;
}

async function ensureMigrationsTable(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       TEXT        PRIMARY KEY,
      checksum   TEXT        NOT NULL,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `);
}

async function readAppliedChecksums(): Promise<Map<string, string>> {
  const { rows } = await pool.query<{ name: string; checksum: string }>(
    "SELECT name, checksum FROM schema_migrations",
  );
  return new Map(rows.map((row) => [row.name, row.checksum]));
}

export async function runMigrations(): Promise<{ applied: string[]; alreadyApplied: string[] }> {
  const lockClient = await pool.connect();
  try {
    await lockClient.query("SELECT pg_advisory_lock($1::bigint)", [MIGRATION_LOCK_ID]);
    await ensureMigrationsTable();

    const files = await readMigrationFiles();
    const appliedChecksums = await readAppliedChecksums();
    const applied: string[] = [];
    const alreadyApplied: string[] = [];

    for (const file of files) {
      const recordedChecksum = appliedChecksums.get(file.name);
      if (recordedChecksum !== undefined) {
        if (recordedChecksum !== file.checksum) {
          throw new Error(
            `Migration "${file.name}" was changed after it was applied. ` +
              "Never edit an applied migration: add a new numbered migration instead.",
          );
        }
        alreadyApplied.push(file.name);
        continue;
      }
      await withTransaction(async (client) => {
        await client.query(file.sql);
        await client.query("INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)", [
          file.name,
          file.checksum,
        ]);
      });
      applied.push(file.name);
    }
    return { applied, alreadyApplied };
  } finally {
    await lockClient.query("SELECT pg_advisory_unlock($1::bigint)", [MIGRATION_LOCK_ID]).catch(() => undefined);
    lockClient.release();
  }
}

export async function getMigrationStatus(): Promise<MigrationStatus[]> {
  const files = await readMigrationFiles();
  const { rows } = await pool.query<{ exists: boolean }>(
    "SELECT to_regclass('schema_migrations') IS NOT NULL AS exists",
  );
  const applied = rows[0]?.exists ? await readAppliedChecksums() : new Map<string, string>();
  return files.map((file) => ({ name: file.name, applied: applied.has(file.name) }));
}
