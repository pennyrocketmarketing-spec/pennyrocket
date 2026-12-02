import { probeStore } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const info = await probeStore();
  return Response.json({
    ok: true,
    service: "pennyrocket",
    store: info.mode,
    supabase: {
      configured: info.supabaseConfigured,
      connected: info.supabaseConnected,
      reason: info.supabaseReason,
    },
    llm: info.llm,
    tts: info.tts,
    twilio: info.twilio,
    stripe: info.stripe,
    stripeBilling: info.stripeBilling,
    locked: info.locked,
  });
}
