import { randomBytes } from "node:crypto";
import type { H3Event } from "nitro/h3";
import { deleteCookie, getCookie, setCookie } from "nitro/h3";
import { query, queryOne } from "./db";

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: "curator" | "member";
}

const COOKIE = "promptshelf_session";
const THIRTY_DAYS = 60 * 60 * 24 * 30;

export async function startSession(event: H3Event, userId: number): Promise<void> {
  const token = randomBytes(32).toString("hex");
  await query("INSERT INTO sessions (token, user_id) VALUES ($1, $2)", [token, userId]);
  setCookie(event, COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: THIRTY_DAYS,
  });
}

export async function endSession(event: H3Event): Promise<void> {
  const token = getCookie(event, COOKIE);
  if (token) await query("DELETE FROM sessions WHERE token = $1", [token]);
  deleteCookie(event, COOKIE, { path: "/" });
}

export async function currentUser(event: H3Event): Promise<CurrentUser | null> {
  const token = getCookie(event, COOKIE);
  if (!token) return null;
  const row = await queryOne<CurrentUser>(
    "SELECT u.id, u.name, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = $1",
    [token],
  );
  return row ?? null;
}
