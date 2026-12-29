import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../utils/db";
import { currentUser } from "../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const id = Number(getRouterParam(event, "id"));
  const comment = Number.isInteger(id)
    ? await queryOne<{ id: number; user_id: number }>("SELECT id, user_id FROM comments WHERE id = $1", [id])
    : undefined;
  if (!comment) throw createError({ statusCode: 404, statusMessage: "Comment not found" });
  if (comment.user_id !== me.id && me.role !== "curator") {
    throw createError({ statusCode: 403, statusMessage: "Only the author or a curator can delete this comment" });
  }

  await query("DELETE FROM comments WHERE id = $1", [id]);
  return { ok: true };
});
