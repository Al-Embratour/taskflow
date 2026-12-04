import { closePool } from "./pool.js";
import { getMigrationStatus, runMigrations } from "./migrate.js";

// Usage:  npm run migrate         (apply pending migrations)
//         npm run migrate:status  (show which migrations are applied)

const command = process.argv[2] ?? "up";

try {
  if (command === "up") {
    const { applied } = await runMigrations();
    if (applied.length === 0) console.log("Database is up to date. Nothing to apply.");
    for (const name of applied) console.log(`Applied ${name}`);
  } else if (command === "status") {
    for (const { name, applied } of await getMigrationStatus()) {
      console.log(`${applied ? "applied" : "PENDING"}  ${name}`);
    }
  } else {
    console.error(`Unknown command "${command}". Use "up" or "status".`);
    process.exitCode = 1;
  }
} catch (error) {
  console.error("Migration failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closePool();
}
