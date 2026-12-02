import { fail, readJson } from "@/lib/http";
import { getSessionUser } from "@/lib/session";
import { withDb } from "@/lib/store";
import { nowIso, siteUrl, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const plan = String(body.plan || "plus");
  if (!["lite", "plus", "unlimited"].includes(plan)) return fail("Choose Lite, Plus, or Unlimited.");
  const user = await getSessionUser();
  const email = String(body.email || user?.email || "");

  if (!process.env.STRIPE_SECRET_KEY) {
    await withDb((db) => {
      db.billingEvents.push({
        id: uid("bill"),
        type: "local.trial",
        summary: `Trial recorded locally for ${plan}. Stripe is not configured.`,
        createdAt: nowIso(),
      });
    }, true);
    return Response.json({ mode: "trial", url: `/dashboard?billing=trial&plan=${plan}` });
  }

  const price = process.env[`STRIPE_PRICE_${plan.toUpperCase()}`];
  if (!price) return fail(`Set STRIPE_PRICE_${plan.toUpperCase()} before charging this plan.`, 500);
  const origin = siteUrl();
  const params = new URLSearchParams();
  params.set("mode", "subscription");
  params.set("success_url", `${origin}/dashboard?billing=success`);
  params.set("cancel_url", `${origin}/dashboard?billing=cancel`);
  params.set("line_items[0][price]", price);
  params.set("line_items[0][quantity]", "1");
  params.set("subscription_data[trial_period_days]", "30");
  if (email.includes("@")) params.set("customer_email", email);

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
  });
  const data = (await response.json()) as { url?: string; error?: { message?: string } };
  if (!response.ok || !data.url) return fail(data.error?.message || "Stripe could not start checkout.", 502);
  return Response.json({ mode: "stripe", url: data.url });
}
