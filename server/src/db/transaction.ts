import type { PoolClient } from "pg";
import { pool } from "./pool.js";

/**
 * Runs several queries as ONE all-or-nothing unit. Use the `client` passed to your callback
 * for every query inside it; if anything throws, everything is rolled back.
 *
 *   await withTransaction(async (client) => {
 *     await client.query("INSERT ...", [a]);
 *     await client.query("UPDATE ...", [b]);
 *   });
 */
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
}
