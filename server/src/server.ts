import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { checkDatabaseConnection, closePool } from "./db/pool.js";
import { getMigrationStatus } from "./db/migrate.js";

// Entry point: check the database, start listening, shut down cleanly.

try {
  await checkDatabaseConnection();
} catch (error) {
  console.error("Cannot connect to PostgreSQL. Check DATABASE_URL and that the server is running.");
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}

const pending = (await getMigrationStatus()).filter((migration) => !migration.applied);
if (pending.length > 0) {
  console.warn(`Warning: ${pending.length} database migration(s) pending. Run "npm run migrate".`);
}

const server = createApp().listen(env.PORT, () => {
  console.log(`Taskflow API listening on port ${env.PORT} (${env.NODE_ENV})`);
});

function shutdown(): void {
  server.close(async () => {
    await closePool();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref(); // force-exit if connections hang
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
