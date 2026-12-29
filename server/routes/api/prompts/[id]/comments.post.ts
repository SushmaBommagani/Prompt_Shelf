import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { ensureDatabase, queryOne } from "../../../../utils/db";
import { currentUser } from "../../../../utils/session";

interface CommentRow {
  id: number;
  body: string;
  user_id: number;
  author_name: string;
  created_at: string;
}

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const id = Number(getRouterParam(event, "id"));
  const body = await readBody<{ body?: unknown }>(event);
  const text = typeof body?.body === "string" ? body.body.trim() : "";
  if (!text) throw createError({ statusCode: 400, statusMessage: "A comment cannot be blank" });
  if (text.length > 2000) {
    throw createError({ statusCode: 400, statusMessage: "A comment can be up to 2000 characters" });
  }

  const visible = Number.isInteger(id)
    ? await queryOne<{ id: number }>(
        "SELECT id FROM prompts WHERE id = $1 AND (is_private = 0 OR author_id = $2)",
        [id, me.id],
      )
    : undefined;
  if (!visible) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });

  const comment = await queryOne<CommentRow>(
    `INSERT INTO comments (prompt_id, user_id, body) VALUES ($1, $2, $3)
     RETURNING id, body, user_id, created_at,
       (SELECT name FROM users WHERE id = $2) AS author_name`,
    [id, me.id, text],
  );

  return {
    id: comment!.id,
    body: comment!.body,
    authorId: comment!.user_id,
    authorName: comment!.author_name,
    createdAt: comment!.created_at,
  };
});
