import { after, before, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { PASSWORD, registerUser, resetDatabase, startTestServer, closePool } from "./helpers.js";
import { errorHandler } from "../src/middlewares/error-handler.js";
import { getSessionCookieOptions } from "../src/utils/cookies.js";

after(() => closePool());

describe("HTTP security", () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  before(async () => {
    await resetDatabase();
    server = await startTestServer();
  });
  after(() => server.close());

  it("sends Helmet security headers and hides the framework", async () => {
    const res = await server.newClient().get("/health");
    assert.equal(res.headers.get("x-content-type-options"), "nosniff");
    assert.ok(res.headers.get("content-security-policy"));
    assert.ok(res.headers.get("strict-transport-security"));
    assert.equal(res.headers.get("x-powered-by"), null);
  });

  it("CORS only allows the configured frontend origin", async () => {
    const client = server.newClient();
    const allowed = await client.request("OPTIONS", "/api/tasks", {
      headers: { Origin: "http://localhost:3000", "Access-Control-Request-Method": "POST" },
    });
    assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal(allowed.headers.get("access-control-allow-credentials"), "true");

    const denied = await client.request("OPTIONS", "/api/tasks", {
      headers: { Origin: "http://evil.example", "Access-Control-Request-Method": "POST" },
    });
    assert.notEqual(denied.headers.get("access-control-allow-origin"), "http://evil.example");
    assert.notEqual(denied.headers.get("access-control-allow-origin"), "*");
  });

  it("CSRF: blocks state-changing requests without the custom header", async () => {
    const client = server.newClient();
    await registerUser(client, "csrf", "csrf@example.com");
    const res = await client.post("/api/tasks", { title: "forged" }, { csrf: false });
    assert.equal(res.status, 403);
    assert.equal((await client.get("/api/tasks")).body.tasks.length, 0);
  });

  it("CSRF: blocks requests from another origin even with the header", async () => {
    const client = server.newClient();
    await client.post("/api/auth/login", { username: "csrf", password: PASSWORD });
    const res = await client.post("/api/tasks", { title: "forged" }, { headers: { Origin: "http://evil.example" } });
    assert.equal(res.status, 403);
  });

  it("answers malformed JSON with 400 and oversized bodies with 413", async () => {
    const client = server.newClient();
    const broken = await client.request("POST", "/api/auth/login", { rawBody: "{not json" });
    assert.equal(broken.status, 400);
    assert.equal(broken.body.error, "Request body is not valid JSON");

    const huge = await client.post("/api/auth/login", { username: "testuser", password: "x".repeat(20_000) });
    assert.equal(huge.status, 413);
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await server.newClient().get("/api/nope");
    assert.equal(res.status, 404);
    assert.deepEqual(res.body, { error: "Not found" });
  });

  it("marks the cookie Secure in production", () => {
    assert.equal(getSessionCookieOptions(true).secure, true);
    assert.equal(getSessionCookieOptions(true).httpOnly, true);
    assert.equal(getSessionCookieOptions(true).sameSite, "strict");
    assert.equal(getSessionCookieOptions(false).secure, false);
  });

  it("never leaks details of unexpected errors to the client", async () => {
    const logged = mock.method(console, "error", () => undefined);
    const app = express();
    app.get("/boom", () => {
      throw new Error("password=hunter2 at /srv/secret/file.ts");
    });
    app.use(errorHandler);
    const probe = app.listen(0);
    await once(probe, "listening");
    const res = await fetch(`http://127.0.0.1:${(probe.address() as AddressInfo).port}/boom`);
    const text = await res.text();
    probe.close();
    logged.mock.restore();

    assert.equal(res.status, 500);
    assert.deepEqual(JSON.parse(text), { error: "Something went wrong on our side" });
    assert.ok(!text.includes("hunter2") && !text.includes("secret") && !text.includes(".ts"));
    assert.equal(logged.mock.callCount(), 1, "the real error is still logged on the server");
  });
});
