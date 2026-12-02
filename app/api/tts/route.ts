import { fail, readJson } from "@/lib/http";
import { getVoice } from "@/lib/voices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return Response.json({ fallback: "browser" }, { status: 501 });
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const text = String(body.text || "").trim().slice(0, 1200);
  if (!text) return fail("Nothing to speak.");
  const persona = getVoice(typeof body.voiceId === "string" ? body.voiceId : "ava");
  const mapped = process.env[`ELEVENLABS_VOICE_${persona.id.toUpperCase()}`] || process.env.ELEVENLABS_VOICE_ID;
  if (!mapped) return Response.json({ fallback: "browser" }, { status: 501 });

  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${mapped}`, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_MODEL || "eleven_turbo_v2_5",
    }),
  });
  if (!response.ok) return Response.json({ fallback: "browser" }, { status: 502 });
  const audio = await response.arrayBuffer();
  return new Response(audio, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
  });
}
