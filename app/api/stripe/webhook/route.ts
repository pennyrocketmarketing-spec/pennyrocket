import Stripe from "stripe";
import { fail } from "@/lib/http";
import { stripeWebhookConfigured } from "@/lib/payments";
import { withDb } from "@/lib/store";
import type { PlanId, Subscription } from "@/lib/types";
import { nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function asPlan(value: unknown): PlanId | null {
  const text = String(value || "").toLowerCase();
  if (text === "lite" || text === "plus" || text === "unlimited") return text;
  return null;
}

function customerId(value: unknown) {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "id" in value && typeof value.id === "string") return value.id;
  return "";
}

function periodEnd(subscription: Stripe.Subscription) {
  const raw = subscription as Stripe.Subscription & {
    current_period_end?: number;
    items?: { data?: Array<{ current_period_end?: number }> };
  };
  const unix = raw.current_period_end || raw.items?.data?.[0]?.current_period_end;
  return unix ? new Date(unix * 1000).toISOString() : null;
}

function planFromSubscription(subscription: Stripe.Subscription) {
  const metadataPlan = asPlan(subscription.metadata?.plan || subscription.metadata?.plan_tier);
  if (metadataPlan) return metadataPlan;
  const price = subscription.items?.data?.[0]?.price;
  return asPlan(price?.lookup_key) || asPlan(price?.metadata?.plan) || asPlan(price?.nickname);
}

function upsertSubscription(
  list: Subscription[],
  next: Omit<Subscription, "createdAt" | "updatedAt"> & { createdAt?: string },
) {
  const now = nowIso();
  const existing = list.find((item) => item.stripeSubscriptionId === next.stripeSubscriptionId);
  if (existing) {
    existing.email = next.email || existing.email;
    existing.stripeCustomerId = next.stripeCustomerId || existing.stripeCustomerId;
    existing.plan = next.plan || existing.plan;
    existing.status = next.status;
    existing.currentPeriodEnd = next.currentPeriodEnd;
    existing.updatedAt = now;
    return existing;
  }
  const created: Subscription = {
    ...next,
    createdAt: next.createdAt || now,
    updatedAt: now,
  };
  list.push(created);
  return created;
}

export async function POST(req: Request) {
  if (!stripeWebhookConfigured()) {
    return fail("Stripe webhook is not configured. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET.", 503);
  }
  const raw = await req.text();
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "");
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(raw, req.headers.get("stripe-signature") || "", process.env.STRIPE_WEBHOOK_SECRET || "");
  } catch {
    return fail("Invalid Stripe signature.", 400);
  }

  let subscription: Stripe.Subscription | null = null;
  let email = "";
  let plan: PlanId | null = null;
  let reference = "";

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    email = session.customer_details?.email || session.customer_email || "";
    reference = session.client_reference_id || "";
    plan = asPlan(reference) || asPlan(session.metadata?.plan);
    const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
    if (subscriptionId) {
      subscription = await stripe.subscriptions.retrieve(subscriptionId);
      plan = plan || planFromSubscription(subscription);
    }
  } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    subscription = event.data.object as Stripe.Subscription;
    plan = planFromSubscription(subscription);
    email = subscription.metadata?.email || "";
  } else {
    await withDb((db) => {
      if (!db.billingEvents.some((item) => item.id === event.id)) {
        db.billingEvents.push({
          id: event.id,
          type: event.type,
          summary: event.type,
          createdAt: nowIso(),
        });
      }
    }, true);
    return Response.json({ received: true, ignored: true });
  }

  if (!subscription) return Response.json({ received: true, stored: false });

  const record = {
    id: subscription.id,
    stripeCustomerId: customerId(subscription.customer),
    stripeSubscriptionId: subscription.id,
    email,
    plan,
    status: event.type === "customer.subscription.deleted" ? "canceled" : subscription.status,
    currentPeriodEnd: periodEnd(subscription),
  };

  await withDb((db) => {
    upsertSubscription(db.subscriptions, record);
    if (!db.billingEvents.some((item) => item.id === event.id)) {
      db.billingEvents.push({
        id: event.id || uid("bill"),
        type: event.type,
        summary: `${event.type} ${record.plan || reference || "plan"} ${record.status} ${record.email}`.trim(),
        createdAt: nowIso(),
      });
    }
  }, true);

  return Response.json({ received: true });
}
