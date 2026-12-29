import pg from "pg";
import { SCHEMA } from "../db/schema";
import { SEED_PROMPTS, SEED_USERS } from "../db/seed";
import { hashPassword } from "./password";

// The Neon connection string is read from DATABASE_URL on the server only.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
  max: 5,
});

export async function query<T = Record<string, any>>(text: string, params: unknown[] = []): Promise<T[]> {
  const result = await pool.query(text, params);
  return result.rows as T[];
}

export async function queryOne<T = Record<string, any>>(text: string, params: unknown[] = []): Promise<T | undefined> {
  const rows = await query<T>(text, params);
  return rows[0];
}

async function seedUsers(client: pg.PoolClient) {
  for (const user of SEED_USERS) {
    await client.query(
      "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)",
      [user.name, user.email, hashPassword(user.password), user.role],
    );
  }
}

async function seedPrompts(client: pg.PoolClient) {
  const idOf = async (email: string) => {
    const { rows } = await client.query("SELECT id FROM users WHERE email = $1", [email]);
    return rows[0].id as number;
  };
  for (const prompt of SEED_PROMPTS) {
    const authorId = await idOf(prompt.authorEmail);
    const { rows } = await client.query(
      "INSERT INTO prompts (title, model, body, author_id, is_private, is_recommended) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id",
      [prompt.title, prompt.model, prompt.body, authorId, prompt.isPrivate ? 1 : 0, prompt.isRecommended ? 1 : 0],
    );
    const promptId = rows[0].id as number;
    await client.query(
      "INSERT INTO prompt_versions (prompt_id, title, body, edited_by) VALUES ($1, $2, $3, $4)",
      [promptId, prompt.title, prompt.body, authorId],
    );
    for (const tag of prompt.tags) {
      await client.query("INSERT INTO prompt_tags (prompt_id, tag) VALUES ($1, $2)", [promptId, tag]);
    }
    for (const rating of prompt.ratings) {
      await client.query(
        "INSERT INTO ratings (prompt_id, user_id, stars) VALUES ($1, $2, $3)",
        [promptId, await idOf(rating.email), rating.stars],
      );
    }
    for (const comment of prompt.comments) {
      await client.query(
        "INSERT INTO comments (prompt_id, user_id, body) VALUES ($1, $2, $3)",
        [promptId, await idOf(comment.email), comment.body],
      );
    }
  }
}

// Builds the tables and the starting data once. If the users table already
// exists, the database has been set up and nothing is changed.
let ready: Promise<void> | undefined;
export function ensureDatabase(): Promise<void> {
  ready ??= (async () => {
    const { rows } = await pool.query("SELECT to_regclass('public.users') AS t");
    if (rows[0].t) return;
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(SCHEMA);
      await seedUsers(client);
      await seedPrompts(client);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  })();
  return ready;
}
