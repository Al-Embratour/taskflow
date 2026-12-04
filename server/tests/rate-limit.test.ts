import "./rate-limit.env.js";
import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { resetDatabase, startTestServer, closePool } from "./helpers.js";

after(() => closePool());

describe("rate limiting", () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  before(async () => {
    await resetDatabase();
    server = await startTestServer();
  });
  after(() => server.close());

  it("blocks repeated login attempts with 429 after the limit", async () => {
    const client = server.newClient();
    const attempt = () => client.post("/api/auth/login", { username: "unknownuser", password: "wrong-password-1" });
    for (let i = 0; i < 3; i++) assert.equal((await attempt()).status, 401);
    const blocked = await attempt();
    assert.equal(blocked.status, 429);
    assert.match(blocked.body.error, /Too many attempts/);
    assert.ok(blocked.headers.get("retry-after") || blocked.headers.get("ratelimit"));
  });
});
