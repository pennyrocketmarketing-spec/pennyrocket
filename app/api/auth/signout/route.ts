import { clearSessionCookie, readToken } from "@/lib/session";
import { withDb } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const token = await readToken();
  if (token) {
    await withDb((db) => {
      db.sessions = db.sessions.filter((session) => session.token !== token);
    }, true);
  }
  await clearSessionCookie();
  return Response.json({ ok: true });
}
