import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../utils/db";
import { currentUser } from "../../../utils/session";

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
    throw createError({ statusCode: 403, statusMessage: "Only the author or a curator can delete this prompt" });
  }

  await query("DELETE FROM prompts WHERE id = $1", [id]);
  return { ok: true };
});
