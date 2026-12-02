import type { PlanId } from "./types";

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  calls: string;
  callLimit: number | null;
  extra: string;
  blurb: string;
  includes: string[];
  adds: string[];
  recommended?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "lite",
    name: "Lite",
    price: 39,
    calls: "30 calls",
    callLimit: 30,
    extra: "£0.49",
    blurb: "For the business that misses the odd call and wants every one answered.",
    includes: [
      "30 answered calls each month",
      "£0.49 for each extra call",
      "Dedicated PennyRocket number",
      "24/7 answering and message taking",
      "FAQ and policy answers",
      "Caller details and email summaries",
    ],
    adds: [],
  },
  {
    id: "plus",
    name: "Plus",
    price: 69,
    calls: "100 calls",
    callLimit: 100,
    extra: "£0.39",
    blurb: "The sweet spot when the phone rings through the day and the diary needs filling.",
    includes: [
      "100 answered calls each month",
      "£0.39 for each extra call",
      "Everything in Lite",
    ],
    adds: [
      "Appointment booking",
      "Google Calendar, Outlook, Cal.com and Calendly",
      "Routing notes by department or person",
    ],
  },
  {
    id: "unlimited",
    name: "Unlimited",
    price: 99,
    calls: "Unlimited calls",
    callLimit: null,
    extra: "Included",
    blurb: "Hand the phones over completely, including the button on your website and your CRM.",
    includes: [
      "Unlimited answered calls",
      "Everything in Plus",
    ],
    adds: [
      "Website call button",
      "API access and CRM webhooks",
      "Custom pronunciation rules",
      "Priority onboarding",
    ],
    recommended: true,
  },
];

export function getPlan(id: string | null | undefined): Plan {
  return PLANS.find((plan) => plan.id === id) || PLANS[1];
}

export function planAllowsBooking(plan: PlanId, kind: "product" | "business") {
  if (kind === "product") return true;
  return plan === "plus" || plan === "unlimited";
}
