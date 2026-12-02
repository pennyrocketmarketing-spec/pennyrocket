import { withDb } from "@/lib/store";
import { requestUrl, validTwilioSignature } from "@/lib/twilio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const raw = await req.text();
  const params = new URLSearchParams(raw);
  if (!validTwilioSignature(requestUrl(req), params, req.headers.get("x-twilio-signature"))) {
    return new Response("Invalid Twilio signature", { status: 403 });
  }
  const callSid = params.get("CallSid") || "";
  const duration = Number(params.get("CallDuration") || 0);
  const status = params.get("CallStatus") || "";
  await withDb((db) => {
    const call = db.calls.find((item) => item.conversationId === `twilio_${callSid}`);
    if (!call) return;
    if (duration > 0) call.durationSec = duration;
    if (status === "completed") call.endedAt = new Date().toISOString();
  }, true);
  return Response.json({ ok: true });
}
