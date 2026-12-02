import { persistBooking } from "@/lib/bookings";
import { receptionistTurn, summariseCall } from "@/lib/engine";
import { PRODUCT_ID } from "@/lib/seed";
import { withDb } from "@/lib/store";
import { getVoice } from "@/lib/voices";
import { requestUrl, sayAndGather, twiml, validTwilioSignature, xmlEscape } from "@/lib/twilio";
import { toPublic, type ChatTurn } from "@/lib/types";
import { redactSensitive, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function xml(body: string) {
  return new Response(body, { headers: { "Content-Type": "text/xml" } });
}

async function handle(req: Request) {
  const raw = await req.text();
  const params = new URLSearchParams(raw);
  const url = requestUrl(req);
  if (!validTwilioSignature(url, params, req.headers.get("x-twilio-signature"))) {
    return new Response("Invalid Twilio signature", { status: 403 });
  }

  const callSid = params.get("CallSid") || uid("twilio");
  const speech = redactSensitive(params.get("SpeechResult") || "").slice(0, 1000);
  const from = params.get("From") || undefined;
  const requested = new URL(req.url).searchParams.get("receptionist");

  const outcome = await withDb((db) => {
    const receptionist =
      db.receptionists.find((item) => item.id === requested) ||
      db.receptionists.find((item) => item.kind === "business" && !item.sample) ||
      db.receptionists.find((item) => item.id !== PRODUCT_ID && item.kind === "business") ||
      db.receptionists.find((item) => item.kind === "product");
    if (!receptionist) return null;
    const profile = toPublic(receptionist);
    let session = db.twilioCalls.find((item) => item.callSid === callSid);
    if (!session) {
      session = { callSid, receptionistId: receptionist.id, from, messages: [], updatedAt: new Date().toISOString() };
      db.twilioCalls.push(session);
    }
    if (!speech) {
      if (!session.messages.length) {
        session.messages.push({ role: "assistant", content: profile.greeting, at: new Date().toISOString() });
      }
      session.updatedAt = new Date().toISOString();
      return { say: session.messages.at(-1)?.content || profile.greeting, done: false, profile, booking: null, conversationId: `twilio_${callSid}` };
    }
    session.messages.push({ role: "user", content: speech, at: new Date().toISOString() });
    const result = receptionistTurn(session.messages, profile);
    session.messages.push({ role: "assistant", content: result.reply, at: new Date().toISOString() });
    session.updatedAt = new Date().toISOString();
    const done = result.state.intent === "bye";
    const summary = summariseCall(session.messages, profile, {
      startedAt: session.messages[0]?.at || new Date().toISOString(),
      durationSec: Math.max(1, session.messages.length * 8),
      source: "twilio",
    });
    const conversationId = `twilio_${callSid}`;
    const existing = db.calls.find((call) => call.conversationId === conversationId);
    const record = {
      id: existing?.id || uid("call"),
      conversationId,
      receptionistId: receptionist.id,
      source: "twilio" as const,
      startedAt: session.messages[0]?.at || new Date().toISOString(),
      endedAt: new Date().toISOString(),
      durationSec: summary ? Math.max(1, session.messages.length * 8) : 0,
      voiceId: receptionist.voiceId,
      callerName: summary.state.captured.name,
      callerCompany: summary.state.captured.company,
      callerPhone: summary.state.captured.phone || from,
      callerEmail: summary.state.captured.email,
      intent: summary.intent,
      sentiment: summary.state.sentiment,
      bookedSlot: summary.state.bookingComplete ? summary.state.captured.slot : undefined,
      transcript: session.messages as ChatTurn[],
      summary: summary.summary,
      emailPreview: summary.emailPreview,
      createdAt: existing?.createdAt || new Date().toISOString(),
    };
    if (existing) Object.assign(existing, record);
    else db.calls.push(record);
    return { say: result.reply, done, profile, booking: result.booking, conversationId };
  }, true);

  if (!outcome) return xml(twiml(`<Say language="en-GB">PennyRocket is not ready yet.</Say><Hangup/>`));
  if (outcome.booking && outcome.conversationId) {
    await persistBooking({
      profile: outcome.profile,
      conversationId: outcome.conversationId,
      booking: outcome.booking,
      source: "Phone call",
    });
  }
  const polly = getVoice(outcome.profile.voiceId).pollyVoice;
  if (outcome.done) {
    return xml(twiml(`<Say language="en-GB" voice="${xmlEscape(polly)}">${xmlEscape(outcome.say)}</Say><Hangup/>`));
  }
  return xml(sayAndGather(outcome.say, url, polly));
}

export async function POST(req: Request) {
  return handle(req);
}

export async function GET() {
  return xml(
    twiml(
      `<Say language="en-GB" voice="Polly.Amy-Neural">PennyRocket voice webhook is ready. Point Twilio at this address with HTTP POST.</Say>`,
    ),
  );
}
