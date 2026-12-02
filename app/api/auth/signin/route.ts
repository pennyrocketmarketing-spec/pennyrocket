import { fail, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { issueToken, roleFor, setSessionCookie } from "@/lib/session";
import { withDb } from "@/lib/store";
import { clientIp, isEmail, normalizeEmail, nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limit = rateLimit(`signin:${clientIp(req)}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return fail("Too many sign-in attempts. Wait a few minutes.", 429);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const email = normalizeEmail(String(body.email || ""));
  const name = String(body.name || "").trim().slice(0, 80);
  const password = String(body.password || "");
  if (!isEmail(email)) return fail("Add a valid email address.");

  const result = await withDb((db) => {
    const existing = db.users.find((user) => user.email === email) || null;
    const decision = roleFor(email, password, existing);
    if (!decision.ok) return { ok: false as const, error: decision.error || "Sign-in failed." };
    const user = existing || {
      id: uid("usr"),
      name: name || email.split("@")[0],
      email,
      role: decision.role,
      createdAt: nowIso(),
    };
    if (!existing) db.users.push(user);
    user.role = decision.role;
    if (name) user.name = name;
    const token = issueToken(db, user.id);
    return { ok: true as const, token, user: { name: user.name, email: user.email, role: user.role } };
  }, true);

  if (!result.ok) return fail(result.error, 401);
  await setSessionCookie(result.token);
  return Response.json({ ok: true, user: result.user });
}
