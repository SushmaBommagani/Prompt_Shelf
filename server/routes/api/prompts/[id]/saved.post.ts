import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../../utils/db";
import { currentUser } from "../../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const id = Number(getRouterParam(event, "id"));
  const body = await readBody<{ saved?: unknown }>(event);
  if (typeof body?.saved !== "boolean") {
    throw createError({ statusCode: 400, statusMessage: "saved must be true or false" });
  }

  const visible = Number.isInteger(id)
    ? await queryOne<{ id: number }>(
        "SELECT id FROM prompts WHERE id = $1 AND (is_private = 0 OR author_id = $2)",
        [id, me.id],
      )
    : undefined;
  if (!visible) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });

  if (body.saved) {
    await query(
      "INSERT INTO saved_prompts (user_id, prompt_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [me.id, id],
    );
  } else {
    await query("DELETE FROM saved_prompts WHERE user_id = $1 AND prompt_id = $2", [me.id, id]);
  }
  return { saved: body.saved };
});
