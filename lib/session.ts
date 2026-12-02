import { createHash, randomBytes } from "crypto";
import { cookies } from "next/headers";
import type { DB, User } from "./types";
import { withDb } from "./store";
import { normalizeEmail, safeEqual, verifyPin } from "./utils";

const COOKIE = "pr_session";
const MAX_AGE = 60 * 60 * 24 * 60;

export function dashboardPassword() {
  return process.env.PENNYROCKET_DASHBOARD_PASSWORD || "";
}

export function ownerEmail() {
  return normalizeEmail(process.env.PENNYROCKET_OWNER_EMAIL || "");
}

export function isLocked() {
  return Boolean(dashboardPassword());
}

export async function readToken() {
  const jar = await cookies();
  return jar.get(COOKIE)?.value || "";
}

export async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.set(COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
}

export async function getSessionUser() {
  const token = await readToken();
  if (!token) return null;
  return withDb((db) => {
    const session = db.sessions.find((item) => item.token === token);
    if (!session) return null;
    const age = Date.now() - new Date(session.createdAt).getTime();
    if (Number.isNaN(age) || age > MAX_AGE * 1000) return null;
    return db.users.find((user) => user.id === session.userId) || null;
  });
}

export function newToken() {
  return randomBytes(32).toString("hex");
}

export function issueToken(db: DB, userId: string) {
  const token = newToken();
  db.sessions.push({ token, userId, createdAt: new Date().toISOString() });
  return token;
}

export async function openSession(userId: string) {
  const token = await withDb((db) => issueToken(db, userId), true);
  await setSessionCookie(token);
  return token;
}

export function roleFor(email: string, password: string, existing?: User | null): { ok: boolean; role: "owner" | "customer"; error?: string } {
  const owner = ownerEmail();
  const dash = dashboardPassword();
  const normalised = normalizeEmail(email);

  if (dash && owner && normalised === owner) {
    if (!safeEqual(password, dash)) return { ok: false, role: "customer", error: "That owner password is not right." };
    return { ok: true, role: "owner" };
  }

  if (dash && !owner) {
    if (!safeEqual(password, dash)) return { ok: false, role: "customer", error: "Enter the dashboard password to sign in." };
    return { ok: true, role: "owner" };
  }

  if (existing?.pinHash) {
    if (!password || !verifyPin(password, existing.pinHash)) {
      return { ok: false, role: existing.role, error: "Enter the PIN from the end of setup." };
    }
    return { ok: true, role: existing.role };
  }

  if (dash && !existing) {
    return { ok: false, role: "customer", error: "No workspace for that email yet. Start a free trial first." };
  }

  if (owner && normalised === owner) return { ok: true, role: "owner" };
  if (!owner && !dash) return { ok: true, role: "owner" };
  return { ok: true, role: existing?.role || "customer" };
}

export function fingerprint(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 12);
}
