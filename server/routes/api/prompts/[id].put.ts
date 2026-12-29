import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { ensureDatabase, pool, queryOne } from "../../../utils/db";
import { currentUser } from "../../../utils/session";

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

  const id = Number(getRouterParam(event, "id"));
  const prompt = Number.isInteger(id)
    ? await queryOne<{ id: number; author_id: number }>("SELECT id, author_id FROM prompts WHERE id = $1", [id])
    : undefined;
  if (!prompt) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });
  if (prompt.author_id !== me.id && me.role !== "curator") {
    throw createError({ statusCode: 403, statusMessage: "Only the author or a curator can edit this prompt" });
  }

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
    await client.query(
      "INSERT INTO prompt_versions (prompt_id, title, body, edited_by) VALUES ($1, $2, $3, $4)",
      [id, title, body, me.id],
    );
    await client.query(
      "UPDATE prompts SET title = $1, model = $2, body = $3, is_private = $4, updated_at = now() WHERE id = $5",
      [title, model, body, input.isPrivate === true ? 1 : 0, id],
    );
    await client.query("DELETE FROM prompt_tags WHERE prompt_id = $1", [id]);
    for (const tag of tags) {
      await client.query("INSERT INTO prompt_tags (prompt_id, tag) VALUES ($1, $2)", [id, tag]);
    }
    await client.query("COMMIT");
    return { id };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
