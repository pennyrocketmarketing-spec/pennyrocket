import { persistBooking } from "@/lib/bookings";
import { receptionistTurn } from "@/lib/engine";
import { fail, readJson } from "@/lib/http";
import { openAiReply } from "@/lib/llm";
import { rateLimit } from "@/lib/rate-limit";
import { PRODUCT_ID } from "@/lib/seed";
import { withDb } from "@/lib/store";
import { toPublic, type ChatTurn } from "@/lib/types";
import { clientIp, redactSensitive, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const limit = rateLimit(`chat:${clientIp(req)}`, 40, 10 * 60 * 1000);
  if (!limit.ok) return fail("Too many demo messages. Wait a minute and try again.", 429);

  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }

  const receptionistId = typeof body.receptionistId === "string" ? body.receptionistId : PRODUCT_ID;
  const conversationId = typeof body.conversationId === "string" && body.conversationId.length < 80
    ? body.conversationId
    : uid("conv");

  const rawMessages = Array.isArray(body.messages) ? body.messages.slice(-30) : [];
  const messages: ChatTurn[] = rawMessages.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const turn = item as Record<string, unknown>;
    const role = turn.role === "assistant" ? "assistant" : turn.role === "user" ? "user" : null;
    const content = typeof turn.content === "string" ? redactSensitive(turn.content).slice(0, 2000) : "";
    if (!role || !content) return [];
    const message: ChatTurn = { role, content, at: typeof turn.at === "string" ? turn.at : undefined };
    return [message];
  });

  const profile = await withDb((db) => {
    const receptionist =
      db.receptionists.find((item) => item.id === receptionistId) ||
      db.receptionists.find((item) => item.kind === "product");
    return receptionist ? toPublic(receptionist) : null;
  });
  if (!profile) return fail("That receptionist could not be found.", 404);

  const result = receptionistTurn(messages, profile);
  if (!result.deterministic) {
    const llm = await openAiReply(messages, profile);
    if (llm) result.reply = llm;
  }
  if (result.booking) {
    await persistBooking({
      profile,
      conversationId,
      booking: result.booking,
      source: profile.kind === "product" ? "Live demo" : "Receptionist call",
    });
  }

  return Response.json({
    reply: result.reply,
    state: result.state,
    suggestions: result.suggestions,
    conversationId,
    receptionistId: profile.id,
  });
}
