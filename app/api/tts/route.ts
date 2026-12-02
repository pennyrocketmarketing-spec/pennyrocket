import { fail, readJson } from "@/lib/http";
import { synthesizeNeural } from "@/lib/neural-tts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const text = String(body.text || "").trim().slice(0, 1200);
  if (!text) return fail("Nothing to speak.");
  const voiceId = typeof body.voiceId === "string" ? body.voiceId : "ava";
  const audio = await synthesizeNeural(text, voiceId);
  if (!audio) return Response.json({ fallback: "browser" }, { status: 501 });
  return new Response(new Uint8Array(audio), {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
  });
}
