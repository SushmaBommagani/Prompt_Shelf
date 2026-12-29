import { defineHandler } from "nitro";
import { readBody, createError } from "nitro/h3";
import { ensureDatabase, queryOne } from "../../../utils/db";
import { hashPassword } from "../../../utils/password";
import { currentUser } from "../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const me = await currentUser(event);
  if (me?.role !== "curator") {
    throw createError({ statusCode: 403, statusMessage: "Only curators can create accounts" });
  }
  const body = await readBody<{ name?: string; email?: string; password?: string }>(event);
  const name = body?.name?.trim() ?? "";
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  if (!name || !email.includes("@") || password.length < 8) {
    throw createError({
      statusCode: 400,
      statusMessage: "Enter a name, an email and a temporary password of at least 8 characters",
    });
  }
  const existing = await queryOne<{ id: number }>("SELECT id FROM users WHERE email = $1", [email]);
  if (existing) {
    throw createError({ statusCode: 409, statusMessage: "An account with this email already exists" });
  }
  const created = await queryOne<{ id: number }>(
    "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'member') RETURNING id",
    [name, email, hashPassword(password)],
  );
  return { id: created!.id, name, email, role: "member" };
});
