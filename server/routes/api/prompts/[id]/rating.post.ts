import { defineHandler } from "nitro";
import { createError, getRouterParam, readBody } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../../utils/db";
import { currentUser } from "../../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const id = Number(getRouterParam(event, "id"));
  const body = await readBody<{ stars?: unknown }>(event);
  const stars = body?.stars;
  if (!Number.isInteger(stars) || (stars as number) < 1 || (stars as number) > 5) {
    throw createError({ statusCode: 400, statusMessage: "Stars must be a whole number from 1 to 5" });
  }

  const visible = Number.isInteger(id)
    ? await queryOne<{ id: number }>(
        "SELECT id FROM prompts WHERE id = $1 AND (is_private = 0 OR author_id = $2)",
        [id, me.id],
      )
    : undefined;
  if (!visible) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });

  await query(
    `INSERT INTO ratings (prompt_id, user_id, stars) VALUES ($1, $2, $3)
     ON CONFLICT (prompt_id, user_id) DO UPDATE SET stars = EXCLUDED.stars, created_at = now()`,
    [id, me.id, stars as number],
  );

  const summary = await queryOne<{ avg_rating: string | null; rating_count: number }>(
    "SELECT AVG(stars) AS avg_rating, COUNT(*)::int AS rating_count FROM ratings WHERE prompt_id = $1",
    [id],
  );

  return {
    avgRating: summary?.avg_rating == null ? null : Number(summary.avg_rating),
    ratingCount: summary?.rating_count ?? 0,
    myRating: stars as number,
  };
});
