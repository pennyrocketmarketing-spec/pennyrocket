import { fail, readJson } from "@/lib/http";
import { summariseCall } from "@/lib/engine";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser, isLocked } from "@/lib/session";
import { PRODUCT_ID } from "@/lib/seed";
import { withDb } from "@/lib/store";
import { toPublic, type ChatTurn } from "@/lib/types";
import { clientIp, redactSensitive, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to view calls.", 401);
  const calls = await withDb((db) => {
    if (!user || user.role === "owner") return db.calls.slice().reverse();
    const ids = new Set(db.receptionists.filter((item) => item.userId === user.id).map((item) => item.id));
    return db.calls.filter((call) => ids.has(call.receptionistId)).reverse();
  });
  return Response.json({ calls });
}

export async function POST(req: Request) {
  const limit = rateLimit(`calls:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (!limit.ok) return fail("Too many calls were saved just now. Try again shortly.", 429);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }

  const receptionistId = typeof body.receptionistId === "string" ? body.receptionistId : PRODUCT_ID;
  const conversationId = typeof body.conversationId === "string" ? body.conversationId.slice(0, 80) : uid("conv");
  const source = ["marketing-demo", "dashboard-test", "widget", "twilio"].includes(String(body.source))
    ? (body.source as "marketing-demo" | "dashboard-test" | "widget" | "twilio")
    : "marketing-demo";
  const durationSec = Math.max(0, Math.min(60 * 60, Number(body.durationSec) || 0));
  const startedAt = typeof body.startedAt === "string" ? body.startedAt : new Date(Date.now() - durationSec * 1000).toISOString();
  const voiceId = typeof body.voiceId === "string" ? body.voiceId.slice(0, 20) : "ava";
  const messages: ChatTurn[] = (Array.isArray(body.messages) ? body.messages : [])
    .slice(-40)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const turn = item as Record<string, unknown>;
      const role = turn.role === "assistant" ? "assistant" : turn.role === "user" ? "user" : null;
      const content = typeof turn.content === "string" ? redactSensitive(turn.content).slice(0, 2000) : "";
      if (!role || !content) return null;
      return { role, content } satisfies ChatTurn;
    })
    .filter((item): item is ChatTurn => Boolean(item));

  const saved = await withDb((db) => {
    const receptionist =
      db.receptionists.find((item) => item.id === receptionistId) ||
      db.receptionists.find((item) => item.kind === "product");
    if (!receptionist) return null;
    const profile = toPublic(receptionist);
    const summary = summariseCall(messages, profile, { startedAt, durationSec, source });
    const existing = db.calls.find((call) => call.conversationId === conversationId);
    const record = {
      id: existing?.id || uid("call"),
      conversationId,
      receptionistId: receptionist.id,
      source,
      startedAt,
      endedAt: new Date().toISOString(),
      durationSec,
      voiceId,
      callerName: summary.state.captured.name,
      callerCompany: summary.state.captured.company,
      callerPhone: summary.state.captured.phone,
      callerEmail: summary.state.captured.email,
      intent: summary.intent,
      sentiment: summary.state.sentiment,
      bookedSlot: summary.state.bookingComplete ? summary.state.captured.slot : undefined,
      transcript: messages,
      summary: summary.summary,
      emailPreview: summary.emailPreview,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    if (existing) {
      Object.assign(existing, record);
      return existing;
    }
    db.calls.push(record);
    return record;
  }, true);

  if (!saved) return fail("That receptionist could not be found.", 404);
  return Response.json({ call: saved });
}
