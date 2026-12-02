import { createHmac, timingSafeEqual } from "crypto";
import { fail } from "@/lib/http";
import { withDb } from "@/lib/store";
import { nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function validSignature(payload: string, header: string | null, secret: string) {
  if (!header) return false;
  const bits = header.split(",").map((part) => part.trim());
  const timestamp = bits.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = bits.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || !signatures.length) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  const left = Buffer.from(expected);
  return signatures.some((signature) => {
    const right = Buffer.from(signature);
    return left.length === right.length && timingSafeEqual(left, right);
  });
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const raw = await req.text();
  if (!secret) return fail("STRIPE_WEBHOOK_SECRET is not set, so unsigned events are ignored.", 501);
  if (!validSignature(raw, req.headers.get("stripe-signature"), secret)) return fail("Invalid Stripe signature.", 400);
  let event: { id?: string; type?: string };
  try {
    event = JSON.parse(raw) as { id?: string; type?: string };
  } catch {
    return fail("Stripe payload was not JSON.");
  }
  await withDb((db) => {
    db.billingEvents.push({
      id: event.id || uid("bill"),
      type: event.type || "unknown",
      summary: event.type || "Stripe event",
      createdAt: nowIso(),
    });
  }, true);
  return Response.json({ received: true });
}
