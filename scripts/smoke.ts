import { receptionistTurn } from "../lib/engine";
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

console.log("smoke ok");
