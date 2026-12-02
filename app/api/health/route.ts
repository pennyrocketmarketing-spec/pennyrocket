import { getStoreInfo } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const info = getStoreInfo();
  return Response.json({
    ok: true,
    service: "pennyrocket",
    store: info.mode,
    llm: info.llm,
    tts: info.tts,
    twilio: info.twilio,
    stripe: info.stripe,
    locked: info.locked,
    databaseUrlPresent: info.databaseUrlPresent,
  });
}
