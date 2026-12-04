import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { PASSWORD, TestClient, registerUser, resetDatabase, startTestServer, closePool } from "./helpers.js";
import { TEST_JWT_SECRET } from "./setup.js";
import { pool } from "../src/db/pool.js";

after(() => closePool());

describe("authentication", () => {
  let server: Awaited<ReturnType<typeof startTestServer>>;
  before(async () => {
    await resetDatabase();
    server = await startTestServer();
  });
  after(() => server.close());

  describe("register", () => {
    it("creates an account and signs the user in with a hardened cookie", async () => {
      const client = server.newClient();
      const res = await registerUser(client, "Ada", "Ada@Example.com ");
      assert.equal(res.status, 201);
      assert.equal(res.body.user.username, "ada");
      assert.equal(res.body.user.email, "ada@example.com"); // trimmed + lowercased
      assert.equal(res.body.passwordHash, undefined);
      assert.equal(res.body.user.passwordHash, undefined);

      const cookie = res.setCookies.find((c) => c.startsWith("token="));
      assert.ok(cookie, "login cookie is set");
      assert.match(cookie, /HttpOnly/i);
      assert.match(cookie, /SameSite=Strict/i);
      assert.equal((await client.get("/api/auth/me")).status, 200);
    });

    it("stores a bcrypt hash, never the password", async () => {
      await registerUser(server.newClient(), "hashtest", "hash@example.com");
      const { rows } = await pool.query("SELECT password_hash FROM users WHERE email = 'hash@example.com'");
      assert.match(rows[0].password_hash, /^\$2[aby]\$/);
      assert.ok(!rows[0].password_hash.includes(PASSWORD));
    });

    it("rejects a duplicate email, including different letter case (409)", async () => {
      await registerUser(server.newClient(), "twinuser", "twin@example.com");
      const res = await registerUser(server.newClient(), "twinuser2", "TWIN@example.com");
      assert.equal(res.status, 409);
    });

    it("rejects weak input with per-field messages (400)", async () => {
      const short = await registerUser(server.newClient(), "shortuser", "short@example.com", "tooshort");
      assert.equal(short.status, 400);
      assert.match(short.body.fields.password, /at least 12/);

      const bad = await registerUser(server.newClient(), "baduser", "not-an-email");
      assert.equal(bad.status, 400);
      assert.ok(bad.body.fields.email);

      const long = await registerUser(server.newClient(), "longuser", "long@example.com", "é".repeat(40)); // 80 bytes
      assert.equal(long.status, 400, "bcrypt would silently truncate past 72 bytes");

      const extra = await server.newClient().post("/api/auth/register", { username: "extrauser", email: "x@example.com", password: PASSWORD, role: "admin" });
      assert.equal(extra.status, 400, "unknown fields are rejected");
    });
  });

  describe("login / logout", () => {
    before(async () => {
      await registerUser(server.newClient(), "loginuser", "login@example.com");
    });

    it("signs in with correct credentials", async () => {
      const client = server.newClient();
      const res = await client.post("/api/auth/login", { username: "LOGINUSER", password: PASSWORD });
      assert.equal(res.status, 200);
      assert.equal(res.body.user.email, "login@example.com");
      assert.equal(res.body.user.username, "loginuser");
      assert.equal((await client.get("/api/auth/me")).status, 200);
    });

    it("gives the same 401 message for a wrong password and an unknown username", async () => {
      const wrongPassword = await server.newClient().post("/api/auth/login", { username: "loginuser", password: "wrong-password-123" });
      const unknownUsername = await server.newClient().post("/api/auth/login", { username: "nobody", password: PASSWORD });
      assert.equal(wrongPassword.status, 401);
      assert.equal(unknownUsername.status, 401);
      assert.equal(wrongPassword.body.error, unknownUsername.body.error);
    });

    it("logout clears the cookie and ends access", async () => {
      const client = server.newClient();
      await client.post("/api/auth/login", { username: "loginuser", password: PASSWORD });
      const res = await client.post("/api/auth/logout");
      assert.equal(res.status, 204);
      assert.equal(client.getCookie("token"), undefined);
      assert.equal((await client.get("/api/auth/me")).status, 401);
    });
  });

  describe("change password", () => {
    it("changes the password and revokes the current session", async () => {
      const client = server.newClient();

      await registerUser(client, "passworduser", "password@example.com");

      const res = await client.patch("/api/auth/password", {
        currentPassword: PASSWORD,
        newPassword: "new-secure-password-123",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.username, "passworduser");

      // The old session must no longer work.
      assert.equal((await client.get("/api/auth/me")).status, 401);

      // The new password must work.
      const login = await server.newClient().post("/api/auth/login", {
        username: "passworduser",
        password: "new-secure-password-123",
      });

      assert.equal(login.status, 200);
    });

    it("rejects a wrong current password", async () => {
      const client = server.newClient();

      await registerUser(client, "wrongpassuser", "wrongpass@example.com");

      const res = await client.patch("/api/auth/password", {
        currentPassword: "incorrect-current-password",
        newPassword: "new-secure-password-123",
      });

      assert.equal(res.status, 401);

      // The original password must still work.
      const login = await server.newClient().post("/api/auth/login", {
        username: "wrongpassuser",
        password: PASSWORD,
      });

      assert.equal(login.status, 200);
    });

    it("rejects a weak new password", async () => {
      const client = server.newClient();

      await registerUser(client, "weakpassuser", "weakpass@example.com");

      const res = await client.patch("/api/auth/password", {
        currentPassword: PASSWORD,
        newPassword: "short",
      });

      assert.equal(res.status, 400);
      assert.ok(res.body.fields.newPassword);

      // The original password must still work.
      const login = await server.newClient().post("/api/auth/login", {
        username: "weakpassuser",
        password: PASSWORD,
      });

      assert.equal(login.status, 200);
    });
  });

  describe("change username", () => {
    it("changes the username after verifying the current password", async () => {
      const client = server.newClient();

      await registerUser(client, "oldusername", "username@example.com");

      const res = await client.patch("/api/auth/username", {
        currentPassword: PASSWORD,
        newUsername: "newusername",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.username, "newusername");
      assert.equal(res.body.user.email, "username@example.com");

      // The current session should remain valid.
      assert.equal((await client.get("/api/auth/me")).status, 200);

      // The new username should work for login.
      const login = await server.newClient().post("/api/auth/login", {
        username: "newusername",
        password: PASSWORD,
      });

      assert.equal(login.status, 200);
    });

    it("rejects a wrong current password", async () => {
      const client = server.newClient();

      await registerUser(client, "wrongusername", "wrongusername@example.com");

      const res = await client.patch("/api/auth/username", {
        currentPassword: "incorrect-password",
        newUsername: "anotherusername",
      });

      assert.equal(res.status, 401);
      assert.equal((await client.get("/api/auth/me")).status, 200);
    });
  });

  describe("session tokens", () => {
    let userId: string;
    before(async () => {
      const res = await registerUser(server.newClient(), "tokenuser", "token@example.com");
      userId = res.body.user.id;
    });

    const clientWithToken = (token: string) => {
      const client: TestClient = server.newClient();
      client.setCookie("token", token);
      return client;
    };
    const sign = (options: jwt.SignOptions = {}, secret = TEST_JWT_SECRET) =>
      jwt.sign({ tokenVersion: 0 }, secret, { subject: userId, issuer: "taskflow", expiresIn: 60, ...options });

    it("rejects requests with no cookie", async () => {
      assert.equal((await server.newClient().get("/api/auth/me")).status, 401);
    });

    it("accepts a correctly signed token (control)", async () => {
      assert.equal((await clientWithToken(sign()).get("/api/auth/me")).status, 200);
    });

    it("rejects a token without a tokenVersion", async () => {
      const tokenWithoutVersion = jwt.sign(
        {},
        TEST_JWT_SECRET,
        {
          subject: userId,
          issuer: "taskflow",
          expiresIn: 60,
        },
      );

      assert.equal(
        (await clientWithToken(tokenWithoutVersion).get("/api/auth/me")).status,
        401,
      );
    });

    it("rejects expired, tampered, wrongly-signed and wrong-issuer tokens", async () => {
      const bad = [
        sign({ expiresIn: -10 }),
        sign().slice(0, -3) + "abc",
        sign({}, "another-secret-another-secret-another-secret"),
        sign({ issuer: "someone-else" }),
        "not-a-jwt",
      ];
      for (const token of bad) {
        assert.equal((await clientWithToken(token).get("/api/auth/me")).status, 401);
      }
    });

    it('rejects an unsigned token ("alg: none" attack)', async () => {
      const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
      const forged = `${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: userId, iss: "taskflow" })}.`;
      assert.equal((await clientWithToken(forged).get("/api/auth/me")).status, 401);
    });

    it("rejects a valid token whose account was deleted", async () => {
      const res = await registerUser(server.newClient(), "deleteduser", "deleted@example.com");
      const client = clientWithToken(sign({ subject: res.body.user.id }));
      await pool.query("DELETE FROM users WHERE id = $1", [res.body.user.id]);
      assert.equal((await client.get("/api/auth/me")).status, 401);
    });
  });
});
