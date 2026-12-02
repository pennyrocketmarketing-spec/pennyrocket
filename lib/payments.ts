import type { PlanId } from "./types";

const LINKS: Record<PlanId, string | undefined> = {
  lite: process.env.NEXT_PUBLIC_STRIPE_LINK_LITE,
  plus: process.env.NEXT_PUBLIC_STRIPE_LINK_PLUS,
  unlimited: process.env.NEXT_PUBLIC_STRIPE_LINK_UNLIMITED,
};

export function stripePaymentLink(plan: PlanId) {
  const value = (LINKS[plan] || "").trim();
  if (!value.startsWith("https://")) return null;
  return value;
}

export function paymentLinksConfigured() {
  return (["lite", "plus", "unlimited"] as PlanId[]).every((plan) => Boolean(stripePaymentLink(plan)));
}

export function stripeWebhookConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_WEBHOOK_SECRET);
}

export function planCheckoutHref(
  plan: PlanId,
  options?: { email?: string | null; reference?: string | null },
) {
  const base = stripePaymentLink(plan);
  if (!base) return `/setup?plan=${plan}`;
  const url = new URL(base);
  const email = (options?.email || "").trim();
  if (email.includes("@")) url.searchParams.set("prefilled_email", email);
  const reference = (options?.reference || plan).trim();
  if (reference) url.searchParams.set("client_reference_id", reference);
  return url.toString();
}
