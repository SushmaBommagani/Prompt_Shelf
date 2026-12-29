import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../../utils/db";
import { currentUser } from "../../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });
  if (me.role !== "curator") {
    throw createError({ statusCode: 403, statusMessage: "Only curators can recommend prompts" });
  }

  const id = Number(getRouterParam(event, "id"));
  const body = await readBody<{ recommended?: boolean }>(event);
  if (typeof body?.recommended !== "boolean") {
    throw createError({ statusCode: 400, statusMessage: "recommended must be true or false" });
  }

  const visible = Number.isInteger(id)
    ? await queryOne<{ id: number }>(
        "SELECT id FROM prompts WHERE id = $1 AND (is_private = 0 OR author_id = $2)",
        [id, me.id],
      )
    : undefined;
  if (!visible) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });

  await query("UPDATE prompts SET is_recommended = $1 WHERE id = $2", [body.recommended ? 1 : 0, id]);
  return { ok: true };
});
