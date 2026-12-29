import { defineHandler } from "nitro";
import { createError, getRouterParam } from "nitro/h3";
import { ensureDatabase, query, queryOne } from "../../../utils/db";
import { currentUser } from "../../../utils/session";

interface DetailRow {
  id: number;
  title: string;
  model: string;
  body: string;
  author_id: number;
  author_name: string;
  is_private: number;
  is_recommended: number;
  avg_rating: string | null;
  rating_count: number;
  my_rating: number | null;
  is_saved: number;
  tags: string | null;
}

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
  const row = Number.isInteger(id)
    ? await queryOne<DetailRow>(
        `SELECT p.id, p.title, p.model, p.body, p.author_id, u.name AS author_name,
                p.is_private, p.is_recommended,
                (SELECT AVG(stars) FROM ratings r WHERE r.prompt_id = p.id) AS avg_rating,
                (SELECT COUNT(*)::int FROM ratings r WHERE r.prompt_id = p.id) AS rating_count,
                (SELECT stars FROM ratings r WHERE r.prompt_id = p.id AND r.user_id = $1) AS my_rating,
                (SELECT COUNT(*)::int FROM saved_prompts s WHERE s.prompt_id = p.id AND s.user_id = $1) AS is_saved,
                (SELECT string_agg(tag, ',') FROM prompt_tags t WHERE t.prompt_id = p.id) AS tags
           FROM prompts p
           JOIN users u ON u.id = p.author_id
          WHERE p.id = $2 AND (p.is_private = 0 OR p.author_id = $1)`,
        [me.id, id],
      )
    : undefined;
  if (!row) throw createError({ statusCode: 404, statusMessage: "Prompt not found" });

  const comments = await query<CommentRow>(
    `SELECT c.id, c.body, c.user_id, u.name AS author_name, c.created_at
       FROM comments c
       JOIN users u ON u.id = c.user_id
      WHERE c.prompt_id = $1
      ORDER BY c.created_at DESC, c.id DESC`,
    [id],
  );

  return {
    id: row.id,
    title: row.title,
    model: row.model,
    body: row.body,
    authorId: row.author_id,
    authorName: row.author_name,
    isPrivate: row.is_private === 1,
    isRecommended: row.is_recommended === 1,
    avgRating: row.avg_rating === null ? null : Number(row.avg_rating),
    ratingCount: row.rating_count,
    myRating: row.my_rating,
    isSaved: row.is_saved === 1,
    tags: row.tags ? row.tags.split(",") : [],
    comments: comments.map((comment) => ({
      id: comment.id,
      body: comment.body,
      authorId: comment.user_id,
      authorName: comment.author_name,
      createdAt: comment.created_at,
    })),
  };
});
