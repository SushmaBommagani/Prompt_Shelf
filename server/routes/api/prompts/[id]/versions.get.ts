import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../../utils/db";
import { currentUser } from "../../../../utils/session";

interface VersionRow {
  id: number;
  title: string;
  body: string;
  editor_name: string;
  created_at: string;
}

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const id = Number(getRouterParam(event, "id"));
  const prompt = Number.isInteger(id)
    ? await queryOne<{ id: number; title: string }>(
        "SELECT id, title FROM prompts WHERE id = $1 AND (is_private = 0 OR author_id = $2)",
        [id, me.id],
      )
    : undefined;
  if (!prompt) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });

  const rows = await query<VersionRow>(
    `SELECT v.id, v.title, v.body, v.created_at, u.name AS editor_name
       FROM prompt_versions v
       JOIN users u ON u.id = v.edited_by
      WHERE v.prompt_id = $1
      ORDER BY v.created_at DESC, v.id DESC`,
    [id],
  );

  return {
    promptId: prompt.id,
    title: prompt.title,
    canRestore: me.role === "curator",
    versions: rows.map((row, index) => ({
      id: row.id,
      title: row.title,
      body: row.body,
      editorName: row.editor_name,
      createdAt: row.created_at,
      isCurrent: index === 0,
    })),
  };
});
