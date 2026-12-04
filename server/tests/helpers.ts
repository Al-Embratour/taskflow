import "./setup.js";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/app.js";
import { runMigrations } from "../src/db/migrate.js";
import { pool } from "../src/db/pool.js";

export const PASSWORD = "correct-horse-battery-staple";

/** Empties the test database and re-applies every migration. */
export async function resetDatabase(): Promise<void> {
  await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  await runMigrations();
}

export interface TestResponse {
  status: number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  body: any;
  headers: Headers;
  setCookies: string[];
}

interface RequestOptions {
  body?: unknown;
  rawBody?: string;
  csrf?: boolean; // send the X-Requested-With header (default true)
  headers?: Record<string, string>;
}

/** A tiny browser stand-in: remembers cookies between requests, like a real browser does. */
export class TestClient {
  private cookies = new Map<string, string>();
  constructor(private readonly baseUrl: string) {}

  setCookie(name: string, value: string): void {
    this.cookies.set(name, value);
  }
  getCookie(name: string): string | undefined {
    return this.cookies.get(name);
  }

  async request(method: string, path: string, options: RequestOptions = {}): Promise<TestResponse> {
    const headers: Record<string, string> = { "Content-Type": "application/json", ...options.headers };
    if (options.csrf !== false) headers["X-Requested-With"] = "XMLHttpRequest";
    if (this.cookies.size > 0) {
      headers.Cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
    }
    const body = options.rawBody ?? (options.body === undefined ? undefined : JSON.stringify(options.body));

    const res = await fetch(`${this.baseUrl}${path}`, { method, headers, body, redirect: "manual" });
    const setCookies = res.headers.getSetCookie();
    for (const line of setCookies) {
      const [pair = ""] = line.split(";");
      const [name = "", value = ""] = pair.split("=");
      if (value === "") this.cookies.delete(name);
      else this.cookies.set(name, value);
    }
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : undefined, headers: res.headers, setCookies };
  }

  get = (path: string, options?: RequestOptions) => this.request("GET", path, options);
  post = (path: string, body?: unknown, options?: RequestOptions) => this.request("POST", path, { body, ...options });
  patch = (path: string, body?: unknown) => this.request("PATCH", path, { body });
  delete = (path: string) => this.request("DELETE", path);
}

/** Starts the real app on a random free port. */
export async function startTestServer() {
  const server = createApp().listen(0);
  await once(server, "listening");
  const baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    baseUrl,
    newClient: () => new TestClient(baseUrl),
    close() {
      server.close();
    },
  };
}

export async function registerUser(client: TestClient, username: string, email: string, password = PASSWORD) {
  return client.post("/api/auth/register", { username , email, password });
}

/** Call once at the top level of a test file: closes the shared connection pool when the file is done. */
export { closePool } from "../src/db/pool.js";
