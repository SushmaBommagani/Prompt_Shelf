import { defineHandler } from "nitro";
import { readBody, createError } from "nitro/h3";
import { ensureDatabase, queryOne } from "../../../utils/db";
import { verifyPassword } from "../../../utils/password";
import { startSession } from "../../../utils/session";

export default defineHandler(async (event) => {
  await ensureDatabase();
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = body?.email?.trim().toLowerCase() ?? "";
  const password = body?.password ?? "";
  const row = await queryOne<{
    id: number;
    name: string;
    email: string;
    role: "curator" | "member";
    password_hash: string;
  }>("SELECT id, name, email, role, password_hash FROM users WHERE email = $1", [email]);
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw createError({ statusCode: 401, statusMessage: "Wrong email or password" });
  }
  await startSession(event, row.id);
  return { id: row.id, name: row.name, email: row.email, role: row.role };
});
