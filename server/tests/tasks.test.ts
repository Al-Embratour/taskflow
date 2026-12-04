import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { TestClient, registerUser, resetDatabase, startTestServer, closePool } from "./helpers.js";
import { pool } from "../src/db/pool.js";

after(() => closePool());

describe("tasks", () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  let alice: TestClient;
  let bob: TestClient;

  before(async () => {
    await resetDatabase();
    server = await startTestServer();
    alice = server.newClient();
    bob = server.newClient();
    await registerUser(alice, "aliceuser", "alice@example.com");
    await registerUser(bob, "bobuser", "bob@example.com");
  });
  after(() => server.close());

  describe("requires sign-in", () => {
    it("returns 401 on every task endpoint without a session", async () => {
      const anon = server.newClient();
      const id = "11111111-1111-4111-8111-111111111111";
      const calls = [
        anon.get("/api/tasks"),
        anon.post("/api/tasks", { title: "x" }),
        anon.get(`/api/tasks/${id}`),
        anon.patch(`/api/tasks/${id}`, { title: "x" }),
        anon.delete(`/api/tasks/${id}`),
      ];
      for (const res of await Promise.all(calls)) assert.equal(res.status, 401);
    });
  });

  describe("CRUD", () => {
    let taskId: string;

    it("creates a task with sensible defaults", async () => {
      const res = await alice.post("/api/tasks", { title: "  Write report  " });
      assert.equal(res.status, 201);
      assert.equal(res.body.task.title, "Write report");
      assert.equal(res.body.task.status, "todo");
      assert.equal(res.body.task.priority, "medium");
      assert.equal(res.body.task.dueDate, null);
      assert.equal(res.body.task.userId, undefined);
      taskId = res.body.task.id;
    });

    it("stores a due date exactly as given (no timezone shift)", async () => {
      const res = await alice.post("/api/tasks", { title: "Dated", dueDate: "2026-12-31", priority: "high" });
      assert.equal(res.status, 201);
      assert.equal(res.body.task.dueDate, "2026-12-31");
    });

    it("reads one task and lists tasks newest first", async () => {
      assert.equal((await alice.get(`/api/tasks/${taskId}`)).body.task.title, "Write report");
      const list = await alice.get("/api/tasks");
      assert.equal(list.status, 200);
      assert.deepEqual(list.body.tasks.map((t: { title: string }) => t.title), ["Dated", "Write report"]);
    });

    it("updates only the fields that were sent", async () => {
      const res = await alice.patch(`/api/tasks/${taskId}`, { status: "in_progress" });
      assert.equal(res.status, 200);
      assert.equal(res.body.task.status, "in_progress");
      assert.equal(res.body.task.title, "Write report");
      assert.ok(new Date(res.body.task.updatedAt) >= new Date(res.body.task.createdAt));
    });

    it("can clear a due date by sending null", async () => {
      await alice.patch(`/api/tasks/${taskId}`, { dueDate: "2026-06-01" });
      const res = await alice.patch(`/api/tasks/${taskId}`, { dueDate: null });
      assert.equal(res.body.task.dueDate, null);
    });

    it("filters the list by status", async () => {
      const res = await alice.get("/api/tasks?status=in_progress");
      assert.deepEqual(res.body.tasks.map((t: { id: string }) => t.id), [taskId]);
    });

    it("deletes a task, then it is gone", async () => {
      assert.equal((await alice.delete(`/api/tasks/${taskId}`)).status, 204);
      assert.equal((await alice.get(`/api/tasks/${taskId}`)).status, 404);
      assert.equal((await alice.delete(`/api/tasks/${taskId}`)).status, 404);
    });
  });

  describe("validation", () => {
    it("rejects bad input with 400 and field messages", async () => {
      const cases: [unknown, string][] = [
        [{ title: "" }, "title"],
        [{ title: "x".repeat(121) }, "title"],
        [{ title: "ok", status: "bogus" }, "status"],
        [{ title: "ok", priority: "urgent" }, "priority"],
        [{ title: "ok", dueDate: "2026-02-31" }, "dueDate"],
        [{ title: "ok", dueDate: "tomorrow" }, "dueDate"],
        [{}, "title"],
      ];
      for (const [body, field] of cases) {
        const res = await alice.post("/api/tasks", body);
        assert.equal(res.status, 400, JSON.stringify(body));
        assert.ok(res.body.fields[field], `expected an error for ${field}`);
      }
    });

    it("rejects unknown fields, so userId can't be injected (mass assignment)", async () => {
      const res = await alice.post("/api/tasks", { title: "sneaky", userId: "11111111-1111-4111-8111-111111111111" });
      assert.equal(res.status, 400);
    });

    it("rejects an empty update, a bad id and a bad filter", async () => {
      const created = await alice.post("/api/tasks", { title: "target" });
      const id = created.body.task.id;
      assert.equal((await alice.patch(`/api/tasks/${id}`, {})).status, 400);
      assert.equal((await alice.get("/api/tasks/not-a-uuid")).status, 400);
      assert.equal((await alice.get("/api/tasks?status=nope")).status, 400);
      assert.equal((await alice.get("/api/tasks?status=todo&status=done")).status, 400);
    });
  });

  describe("authorization: users cannot touch each other's tasks", () => {
    let aliceTaskId: string;
    before(async () => {
      const res = await alice.post("/api/tasks", { title: "Alice private task" });
      aliceTaskId = res.body.task.id;
    });

    it("hides Alice's tasks from Bob's list", async () => {
      const res = await bob.get("/api/tasks");
      assert.equal(res.status, 200);
      assert.equal(res.body.tasks.length, 0);
    });

    it("returns 404 (not 403) when Bob reads, edits or deletes Alice's task", async () => {
      assert.equal((await bob.get(`/api/tasks/${aliceTaskId}`)).status, 404);
      assert.equal((await bob.patch(`/api/tasks/${aliceTaskId}`, { title: "hacked", status: "done" })).status, 404);
      assert.equal((await bob.delete(`/api/tasks/${aliceTaskId}`)).status, 404);
    });

    it("leaves Alice's task untouched after Bob's attempts", async () => {
      const res = await alice.get(`/api/tasks/${aliceTaskId}`);
      assert.equal(res.body.task.title, "Alice private task");
      assert.equal(res.body.task.status, "todo");
    });

    it("keeps each user's data separate in the database", async () => {
      const { rows } = await pool.query(
        "SELECT count(*)::int AS n FROM tasks t JOIN users u ON u.id = t.user_id WHERE u.email = 'bob@example.com'",
      );
      assert.equal(rows[0].n, 0);
    });
  });

  describe("SQL injection", () => {
    it("stores hostile text literally and leaves the tables intact", async () => {
      const evil = "'); DROP TABLE tasks; --";
      const created = await alice.post("/api/tasks", { title: evil, description: "' OR '1'='1" });
      assert.equal(created.status, 201);
      assert.equal(created.body.task.title, evil);
      assert.equal((await alice.get("/api/tasks")).status, 200);
      const { rows } = await pool.query("SELECT to_regclass('tasks') IS NOT NULL AS ok");
      assert.equal(rows[0].ok, true);
    });

    it("rejects injection attempts in the filter and in the id", async () => {
      assert.equal((await alice.get("/api/tasks?status=todo'%20OR%20'1'='1")).status, 400);
      assert.equal((await alice.get("/api/tasks/1%27%20OR%20%271%27=%271")).status, 400);
    });
  });
});
