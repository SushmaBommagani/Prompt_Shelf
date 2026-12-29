import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { ensureDatabase, pool, queryOne } from "../../../../../../utils/db";
import { currentUser } from "../../../../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });
  if (me.role !== "curator") {
    throw createError({ statusCode: 403, statusMessage: "Only curators can restore a version" });
  }

  const id = Number(getRouterParam(event, "id"));
  const versionId = Number(getRouterParam(event, "versionId"));
  const version =
    Number.isInteger(id) && Number.isInteger(versionId)
      ? await queryOne<{ title: string; body: string }>(
          `SELECT v.title, v.body
             FROM prompt_versions v
             JOIN prompts p ON p.id = v.prompt_id
            WHERE v.id = $1 AND v.prompt_id = $2 AND (p.is_private = 0 OR p.author_id = $3)`,
          [versionId, id, me.id],
        )
      : undefined;
  if (!version) throw createError({ statusCode: 404, statusMessage: "Version not found" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(
      "INSERT INTO prompt_versions (prompt_id, title, body, edited_by) VALUES ($1, $2, $3, $4)",
      [id, version.title, version.body, me.id],
    );
    await client.query("UPDATE prompts SET title = $1, body = $2, updated_at = now() WHERE id = $3", [
      version.title,
      version.body,
      id,
    ]);
    await client.query("COMMIT");
    return { ok: true };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
});
