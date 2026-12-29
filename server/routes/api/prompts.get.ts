import { defineHandler } from "nitro";
import { createError } from "nitro/h3";
import { ensureDatabase, query } from "../../utils/db";
import { currentUser } from "../../utils/session";

interface PromptRow {
  id: number;
  title: string;
  model: string;
  author_id: number;
  author_name: string;
  is_private: number;
  is_recommended: number;
  avg_rating: string | null;
  rating_count: number;
  tags: string | null;
}

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (!me) throw createError({ statusCode: 401, statusMessage: "Sign in first" });

  const rows = await query<PromptRow>(
    `SELECT p.id, p.title, p.model, p.author_id, u.name AS author_name,
            p.is_private, p.is_recommended,
            (SELECT AVG(stars) FROM ratings r WHERE r.prompt_id = p.id) AS avg_rating,
            (SELECT COUNT(*)::int FROM ratings r WHERE r.prompt_id = p.id) AS rating_count,
            (SELECT string_agg(tag, ',') FROM prompt_tags t WHERE t.prompt_id = p.id) AS tags
       FROM prompts p
       JOIN users u ON u.id = p.author_id
      WHERE p.is_private = 0 OR p.author_id = $1
      ORDER BY lower(p.title)`,
    [me.id],
  );

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    model: row.model,
    authorId: row.author_id,
    authorName: row.author_name,
    isPrivate: row.is_private === 1,
    isRecommended: row.is_recommended === 1,
    avgRating: row.avg_rating === null ? null : Number(row.avg_rating),
    ratingCount: row.rating_count,
    tags: row.tags ? row.tags.split(",") : [],
  }));
});
