import { receptionistTurn } from "../lib/engine";
import { planCheckoutHref } from "../lib/payments";
import { createSeed } from "../lib/seed";
import {
  appointmentFromRow,
  appointmentToRow,
  callFromRow,
  callToRow,
  leadFromRow,
  leadToRow,
  receptionistFromRow,
  receptionistToRow,
} from "../lib/supabase-map";
import type { PublicProfile } from "../lib/types";
import { defaultHours } from "../lib/types";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const product: PublicProfile = {
  id: "rcp_product",
  kind: "product",
  businessName: "PennyRocket",
  websiteUrl: "https://pennyrocket.co.uk",
  description: "AI receptionist for UK SMBs.",
  services: ["AI receptionist", "Appointment booking"],
  plan: "unlimited",
  greeting: "Hello, you've reached PennyRocket.",
  receptionistName: "Ava",
  voiceId: "ava",
  tone: "Warm",
  instructions: "Offer a demo.",
  pronunciations: [],
  faqs: [],
  policies: "No card numbers.",
  captureFields: ["name", "company", "phone", "email", "reason"],
  hours: defaultHours(),
  calendars: { google: true, outlook: true, calcom: true, calendly: true },
  pennyrocketNumber: "0808 168 2140",
};

const hale: PublicProfile = {
  ...product,
  id: "rcp_hale",
  kind: "business",
  businessName: "Hale & Birch",
  plan: "plus",
  description: "Independent accountants in Manchester.",
  services: ["Year-end accounts", "Payroll", "VAT returns"],
  faqs: [
    {
      id: "faq_payroll",
      question: "Do you run payroll?",
      answer: "Yes. Payroll is run monthly for clients on the payroll service.",
    },
  ],
  policies: "No tax advice on the reception line.",
  greeting: "Good morning, Hale and Birch.",
};

const lite: PublicProfile = { ...hale, plan: "lite" };

function say(profile: PublicProfile, lines: string[]) {
  const messages: { role: "user" | "assistant"; content: string }[] = [];
  let last = receptionistTurn(messages, profile);
  for (const line of lines) {
    messages.push({ role: "user", content: line });
    last = receptionistTurn(messages, profile);
    messages.push({ role: "assistant", content: last.reply });
  }
  return last;
}

const plans = say(product, ["What plans do you offer?"]);
assert(/lite/i.test(plans.reply) && /unlimited/i.test(plans.reply), plans.reply);

const pricing = say(product, ["How much does it cost?"]);
assert(/thirty-nine/i.test(pricing.reply), `pricing reply missing lite price: ${pricing.reply}`);
assert(/unlimited/i.test(pricing.reply), `pricing reply missing unlimited: ${pricing.reply}`);
assert(!pricing.booking, "pricing should not book");

const gdpr = say(product, ["Are you GDPR compliant?"]);
assert(/GDPR/i.test(gdpr.reply), gdpr.reply);

const booked = say(product, [
  "I'd like to book a demo",
  "Sarah Lewis",
  "Lewis & Co",
  "sarah@lewis.example",
  "tomorrow at 10am",
]);
assert(booked.state.bookingComplete, `booking incomplete: ${JSON.stringify(booked.state.captured)} / ${booked.reply}`);
assert(booked.booking?.captured.name === "Sarah Lewis", booked.reply);
assert(/you're booked in/i.test(booked.reply), booked.reply);
assert(booked.state.captured.email === "sarah@lewis.example", "email missing");

const oneshot = say(product, [
  "Please book a callback. I'm Tom Gallagher from Gallagher Plumbing. Email tom@gallagher.example tomorrow afternoon.",
]);
assert(oneshot.state.bookingComplete, `oneshot incomplete: ${JSON.stringify(oneshot.state.captured)} :: ${oneshot.reply}`);
assert(oneshot.state.captured.name === "Tom Gallagher", JSON.stringify(oneshot.state.captured));
assert(/Gallagher Plumbing/i.test(oneshot.state.captured.company || ""), JSON.stringify(oneshot.state.captured));

const payroll = say(hale, ["Do you do payroll?"]);
assert(/payroll/i.test(payroll.reply), payroll.reply);
assert(/monthly/i.test(payroll.reply), payroll.reply);

const hours = say(hale, ["What are your opening hours?"]);
assert(/09:00|Monday/i.test(hours.reply), hours.reply);

const card = say(product, ["My card number is 4242 4242 4242 4242"]);
assert(/don't share card numbers/i.test(card.reply), card.reply);
assert(!/4242/.test(card.reply), card.reply);

const callback = say(lite, ["I'd like to book an appointment", "Nina Shah", "Shah Dental", "07700 900111", "Friday at 2pm"]);
assert(callback.state.bookingComplete, JSON.stringify(callback.state));
assert(callback.booking?.status === "pending", callback.booking?.status || "missing");
assert(/callback/i.test(callback.reply), callback.reply);

const fallback = say(hale, ["Do you offer helicopter tours of the peaks?"]);
assert(/won't guess|don't have that detail|message/i.test(fallback.reply), fallback.reply);

const seeded = createSeed();
const haleRecord = seeded.receptionists.find((item) => item.id === "rcp_hale");
assert(haleRecord, "seed receptionist missing");
const restored = receptionistFromRow(receptionistToRow(haleRecord!));
assert(restored.businessName === "Hale & Birch", "receptionist roundtrip name");
assert(restored.faqs.some((faq) => /payroll/i.test(faq.question)), "receptionist roundtrip faqs");
assert(restored.pennyrocketNumber === haleRecord!.pennyrocketNumber, "forwarding number roundtrip");
assert(restored.summaryEmail === haleRecord!.summaryEmail, "summary email roundtrip");
const trial = seeded.leads.find((lead) => lead.type === "trial");
assert(trial, "trial lead missing");
const trialRow = leadToRow(trial!);
assert(trialRow.type === "trial_signup", "trial maps to trial_signup");
assert(leadFromRow(trialRow).type === "trial", "trial_signup maps back to trial");
const demoLead = seeded.leads.find((lead) => lead.type === "demo-booking");
assert(leadToRow(demoLead!).type === "demo_call", "demo booking maps to demo_call");
const call = callFromRow(callToRow(seeded.calls[0]));
assert(call.callerName === seeded.calls[0].callerName, "call roundtrip");
assert(call.emailPreview === seeded.calls[0].emailPreview, "email preview roundtrip");
const appointment = appointmentFromRow(appointmentToRow(seeded.appointments[0], { calendarProvider: "google" }));
assert(appointment.slot === seeded.appointments[0].slot, "appointment roundtrip");
assert(appointment.callerName === seeded.appointments[0].callerName, "appointment caller roundtrip");
assert(planCheckoutHref("lite") === "/setup?plan=lite", planCheckoutHref("lite"));
assert(!planCheckoutHref("plus").includes("buy.stripe.com"), "payment links stay empty without env");
assert(seeded.subscriptions.length === 0, "seed subscriptions");

console.log("smoke ok");
