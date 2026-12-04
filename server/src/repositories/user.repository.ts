import { pool } from "../db/pool.js";
import type { User, UserWithPassword } from "../types/models.js";

// All SQL that touches the `users` table lives in this file.
// Values are always passed as $1, $2... parameters, never glued into the SQL string.

export const userRepository = {
  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const { rows } = await pool.query<UserWithPassword>(
      `SELECT id, username, email, password_hash AS "passwordHash"
         FROM users
        WHERE email = $1`,
      [email],
    );
    return rows[0] ?? null;
  },

  async findByUsername(username: string): Promise<UserWithPassword | null> {
    const { rows } = await pool.query<UserWithPassword>(
      `SELECT id, username, email, password_hash AS "passwordHash"
      FROM users
      WHERE username = $1`,
      [username],
    );
    return rows[0] ?? null;
  },

  async findById(id: string): Promise<User | null> {
    const { rows } = await pool.query<User>(`SELECT id, username, email FROM users WHERE id = $1`, [id]);
    return rows[0] ?? null;
  },

  async findByIdWithPassword(id: string): Promise<UserWithPassword | null> {
    const { rows } = await pool.query<UserWithPassword>(
      `SELECT id, username, email, password_hash AS "passwordHash"
      FROM users
      WHERE id = $1`,
      [id],
    );
    return rows[0] ?? null;
  },

  async getTokenVersion(id: string): Promise<number | null> {
    const { rows } = await pool.query<{ token_version: number }>(
      `SELECT token_version
      FROM users
      WHERE id = $1`,
      [id],
    );
    return rows[0]?.token_version ?? null;
  },

  async updatePasswordAndRevokeSessions(id: string, passwordHash: string): Promise<void> {
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      await client.query(
        `UPDATE users
       SET password_hash = $2,
           token_version = token_version + 1
       WHERE id = $1`,
        [id, passwordHash],
      );

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },


  async updateUsername(id: string, newUsername: string): Promise<User | null> {
    const { rows } = await pool.query<User>(
      `UPDATE users
      SET username = $2
      WHERE id = $1
      RETURNING  id, username, email`,
      [id, newUsername],
    );
    return rows[0] ?? null;
  },


  async create(username: string, email: string, passwordHash: string): Promise<User> {
    const { rows } = await pool.query<User>(
      `INSERT INTO users (username, email, password_hash)
        VALUES ($1, $2, $3)
        RETURNING id, username, email`,
      [username, email, passwordHash],
    );
    return rows[0] as User; // INSERT ... RETURNING always yields the new row
  },
};
