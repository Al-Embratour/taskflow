import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, startTestServer, closePool } from "./helpers.js";
import { getMigrationStatus, runMigrations } from "../src/db/migrate.js";
import { checkDatabaseConnection, pool } from "../src/db/pool.js";
import { withTransaction } from "../src/db/transaction.js";

after(() => closePool());

describe("PostgreSQL connection", () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  before(async () => {
    await resetDatabase();
    server = await startTestServer();
  });
  after(() => server.close());

  it("connects through the pool", async () => {
    await checkDatabaseConnection();
    const { rows } = await pool.query<{ version: string }>("SELECT version()");
    assert.match(rows[0]?.version ?? "", /^PostgreSQL/);
  });

  it("GET /health reports the database as up", async () => {
    const res = await server.newClient().get("/health");
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: "ok", database: "up" });
  });

  it("returns parameter values as typed data (DATE stays a plain string)", async () => {
    const { rows } = await pool.query<{ d: string }>("SELECT DATE '2026-03-05' AS d");
    assert.equal(rows[0]?.d, "2026-03-05");
  });
});

describe("migrations", () => {
  before(resetDatabase);

  it("creates every table on an empty database", async () => {
    const { rows } = await pool.query<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name",
    );
    assert.deepEqual(rows.map((r) => r.table_name), ["schema_migrations", "tasks", "users"]);
  });

  it("records each applied migration", async () => {
    const status = await getMigrationStatus();
    assert.ok(status.length >= 2);
    assert.ok(status.every((m) => m.applied));
  });

  it("is idempotent: running again applies nothing", async () => {
    const result = await runMigrations();
    assert.deepEqual(result.applied, []);
    assert.ok(result.alreadyApplied.length >= 2);
  });

  it("refuses to continue if an applied migration file was edited", async () => {
    await pool.query("UPDATE schema_migrations SET checksum = 'tampered' WHERE name = '001_create_users.sql'");
    await assert.rejects(runMigrations(), /was changed after it was applied/);
    await resetDatabase();
  });

  it("rolls a failing migration back completely", async () => {
    await assert.rejects(
      withTransaction(async (client) => {
        await client.query("CREATE TABLE rollback_probe (id int)");
        throw new Error("boom");
      }),
      /boom/,
    );
    const { rows } = await pool.query("SELECT to_regclass('rollback_probe') AS t");
    assert.equal(rows[0].t, null);
  });
});

describe("database constraints (last line of defence)", () => {
  before(resetDatabase);

  const insertUser = (username: string, email: string) =>
    pool.query("INSERT INTO users (username, email, password_hash) VALUES ($1, $2, 'x') RETURNING id", [username, email]);

  it("rejects duplicate emails", async () => {
    await insertUser("dubuser", "dup@example.com");
    await assert.rejects(insertUser("dupuser2", "dup@example.com"), { code: "23505" });
  });

  it("rejects emails that are not lowercase", async () => {
    await assert.rejects(insertUser("upperuser", "Upper@Example.com"), { code: "23514" });
  });

  it("rejects invalid task status/priority and orphan tasks", async () => {
    const { rows } = await insertUser("owneruser", "owner@example.com");
    const userId = rows[0].id;
    await assert.rejects(
      pool.query("INSERT INTO tasks (user_id, title, status) VALUES ($1, 't', 'bogus')", [userId]),
      { code: "23514" },
    );
    await assert.rejects(
      pool.query("INSERT INTO tasks (user_id, title) VALUES (gen_random_uuid(), 't')"),
      { code: "23503" },
    );
  });

  it("deletes a user's tasks when the user is deleted", async () => {
    const { rows } = await insertUser("cascadeuser", "cascade@example.com");
    await pool.query("INSERT INTO tasks (user_id, title) VALUES ($1, 'gone soon')", [rows[0].id]);
    await pool.query("DELETE FROM users WHERE id = $1", [rows[0].id]);
    const left = await pool.query("SELECT 1 FROM tasks WHERE user_id = $1", [rows[0].id]);
    assert.equal(left.rowCount, 0);
  });
});

