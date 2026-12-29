import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { ensureDatabase, pool } from "../../utils/db";
import { currentUser } from "../../utils/session";

interface PromptInput {
  title?: unknown;
  model?: unknown;
  body?: unknown;
  tags?: unknown;
  isPrivate?: unknown;
}

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const input = (await readBody<PromptInput>(event)) ?? {};
  const title = typeof input.title === "string" ? input.title.trim() : "";
  const body = typeof input.body === "string" ? input.body.trim() : "";
  const model = typeof input.model === "string" && input.model.trim() !== "" ? input.model.trim() : "Any model";
  const tags = Array.isArray(input.tags)
    ? [...new Set(input.tags.map((tag) => String(tag).trim().toLowerCase()).filter(Boolean))]
    : [];
  if (!title || !body || tags.length === 0) {
    throw createError({ statusCode: 400, statusMessage: "A title, text and at least one tag are required" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "INSERT INTO prompts (title, model, body, author_id, is_private) VALUES ($1, $2, $3, $4, $5) RETURNING id",
      [title, model, body, me.id, input.isPrivate === true ? 1 : 0],
    );
    const id = rows[0].id as number;
    for (const tag of tags) {
      await client.query("INSERT INTO prompt_tags (prompt_id, tag) VALUES ($1, $2)", [id, tag]);
    }
    await client.query(
      "INSERT INTO prompt_versions (prompt_id, title, body, edited_by) VALUES ($1, $2, $3, $4)",
      [id, title, body, me.id],
    );
    await client.query("COMMIT");
    return { id };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
