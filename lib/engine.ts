import { planAllowsBooking } from "./plans";
import type {
  BookingDraft,
  CapturedDetails,
  EngineResult,
  EngineState,
  FaqItem,
  PublicProfile,
} from "./types";
import { intentLabel, redactSensitive } from "./utils";

const NAME_STOP = new Set([
  "interested",
  "calling",
  "looking",
  "wondering",
  "trying",
  "not",
  "good",
  "here",
  "just",
  "after",
  "hoping",
  "keen",
  "sorry",
  "unsure",
  "a",
  "the",
  "an",
]);

const INTENTS: { id: string; keys: string[] }[] = [
  { id: "pricing", keys: ["price", "pricing", "cost", "how much", "per month", "expensive", "£", "pound", "plan", "plans", "package", "packages"] },
  { id: "trial", keys: ["free trial", "try free", "no card", "cancel anytime", "no contract", "first month"] },
  { id: "number", keys: ["existing number", "keep my number", "keep our number", "call forward", "divert", "port my"] },
  { id: "calendar", keys: ["google calendar", "outlook", "calendly", "cal.com", "cal com", "diary", "calendar"] },
  { id: "integration", keys: ["integrat", "webhook", "crm", "api", "hubspot", "salesforce", "zapier", "xero"] },
  { id: "gdpr", keys: ["gdpr", "data protection", "privacy", "hosting", "eu host", "uk host", "personal data"] },
  { id: "recording", keys: ["record", "recording", "audio"] },
  { id: "summary", keys: ["summary", "transcript", "email me the call", "call notes"] },
  { id: "voice", keys: ["voice", "sound like", "accent", "natural", "ava", "emily", "grace", "james", "amara"] },
  { id: "language", keys: ["language", "welsh", "french", "polish", "spanish", "urdu", "punjabi"] },
  { id: "setup", keys: ["set up", "setup", "how long", "60 second", "technical", "install", "wizard"] },
  { id: "hours", keys: ["24/7", "out of hours", "after hours", "opening hours", "what time", "are you open", "when are you"] },
  { id: "fallback", keys: ["fallback", "real person", "human", "speak to someone", "transfer", "manager"] },
  { id: "compare", keys: ["phone menu", "ivr", "voicemail", "answering machine", "press 1", "compared"] },
  { id: "services", keys: ["service", "offer", "do you do", "can you help", "what do you"] },
  { id: "about", keys: ["about you", "who are you", "what is this", "tell me about"] },
];

function blankCaptured(): CapturedDetails {
  return {};
}

function blankState(): EngineState & {
  lastUser: string;
  interrupted: boolean;
} {
  return {
    intent: "unknown",
    booking: false,
    bookingComplete: false,
    slotUpdated: false,
    alreadyConfirmed: false,
    captured: blankCaptured(),
    sentiment: "neutral",
    lastUser: "",
    interrupted: false,
  };
}

function classify(text: string) {
  const t = text.toLowerCase();
  let best = { id: "unknown", score: 0 };
  for (const row of INTENTS) {
    let score = 0;
    for (const key of row.keys) {
      if (t.includes(key)) score += key.length > 8 ? 3 : 2;
    }
    if (score > best.score) best = { id: row.id, score };
  }
  return best.score >= 2 ? best.id : "unknown";
}

function isBookingIntent(text: string) {
  return /\b(book|booking|callback|call me back|appointment|schedule|demo|sign me up|hold a time|reserve)\b/i.test(text);
}

function looksLikeQuestion(text: string) {
  const t = text.trim().toLowerCase();
  if (t.includes("?")) return true;
  return /^(what|how|why|where|who|can you|could you|do you|does|is |are |will you|would you)\b/.test(t);
}

export function extractEmail(text: string) {
  const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  return match?.[0];
}

export function extractPhone(text: string) {
  const match = text.match(/(?:\+44\s?|0)(?:\d[\s-]?){9,12}\d/);
  if (!match) return undefined;
  const digits = match[0].replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 13) return undefined;
  return match[0].replace(/\s+/g, " ").trim();
}

function cleanName(value: string) {
  const words = value
    .replace(/[^a-z'\-\s]/gi, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 3)
    .filter(Boolean);
  if (!words.length || words.length > 3) return undefined;
  if (words.some((word) => NAME_STOP.has(word.toLowerCase()))) return undefined;
  if (words.join(" ").length < 2) return undefined;
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

export function extractName(text: string, aggressive = false) {
  const targeted = text.match(
    /(?:my name is|this is|name's|i'm|i am)\s+([a-z][a-z'\-]+(?:\s+[a-z][a-z'\-]+){0,2})(?=\s+from|\s+at|\s+with|\.|,|!|$)/i,
  );
  if (targeted?.[1]) {
    const name = cleanName(targeted[1]);
    if (name) return name;
  }
  if (!aggressive) return undefined;
  if (looksLikeQuestion(text)) return undefined;
  return cleanName(text);
}

export function extractCompany(text: string, aggressive = false) {
  const targeted = text.match(
    /(?:company is|business is|we're from|we are from|i'm from|i am from|from|with)\s+([a-z0-9&'.\-]+(?:\s+[a-z0-9&'.\-]+){0,4})/i,
  );
  if (targeted?.[1] && !/@/.test(targeted[1])) {
    const company = tidyCompany(targeted[1]);
    if (company) return company;
  }
  if (!aggressive || looksLikeQuestion(text) || /@/.test(text)) return undefined;
  return tidyCompany(text);
}

function tidyCompany(value: string) {
  const cut = value.split(/\b(email|phone|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|please)\b/i)[0];
  const words = cut.replace(/[^a-z0-9&'.\-\s]/gi, " ").trim().split(/\s+/).filter(Boolean).slice(0, 5);
  if (!words.length || words.length > 5) return undefined;
  const banned = ["yes", "no", "ok", "okay", "sure", "please", "thanks", "hello", "hi"];
  if (words.every((word) => banned.includes(word.toLowerCase()))) return undefined;
  return words.map((word) => (word.length <= 3 && word === word.toUpperCase() ? word : word.charAt(0).toUpperCase() + word.slice(1))).join(" ");
}

export function extractSlot(text: string, aggressive = false) {
  const t = text.toLowerCase();
  const hasDay = /\b(today|tomorrow|tonight|next week|this morning|this afternoon|this evening|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(t);
  const time = t.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b([01]?\d|2[0-3]):[0-5]\d\b|\bhalf past\b|\b(morning|afternoon|evening)\b/);
  if (!aggressive && !hasDay && !time) return undefined;
  if (aggressive && looksLikeQuestion(text) && !hasDay && !/\b\d/.test(text)) return undefined;
  if (!hasDay && !time) return undefined;
  const piece = text
    .replace(/[.]/g, " ")
    .split(/\b(my name|email|phone|company)\b/i)[0]
    .replace(/\s+/g, " ")
    .trim();
  if (piece.length > 80) {
    const focused = piece.match(
      /((?:next\s+)?(?:today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|this morning|this afternoon|this evening|next week)(?:[^.]{0,40}))/i,
    );
    return focused?.[1]?.trim();
  }
  return piece.replace(/^(can we do|let's do|lets do|how about|make it|change it to|actually)\s+/i, "").trim();
}

function extractPlan(text: string): EngineState["planInterest"] {
  if (/\bunlimited\b/i.test(text)) return "unlimited";
  if (/\bplus\b/i.test(text)) return "plus";
  if (/\blite\b/i.test(text)) return "lite";
  return undefined;
}

function sentimentOf(text: string): EngineState["sentiment"] {
  const t = text.toLowerCase();
  if (/\b(angry|furious|terrible|awful|rubbish|worst|unhappy|complaint|useless)\b/.test(t)) return "negative";
  if (/\b(great|love|perfect|brilliant|excellent|happy|thanks|thank you|wonderful|good)\b/.test(t)) return "positive";
  return "neutral";
}

function expectingFrom(text: string): "name" | "company" | "contact" | "slot" | null {
  const t = text.toLowerCase();
  if (t.includes("you're booked in")) return null;
  if (t.includes("who should i say")) return "name";
  if (t.includes("which company")) return "company";
  if (t.includes("phone number or email")) return "contact";
  if (t.includes("what day and time")) return "slot";
  return null;
}

function required(profile: PublicProfile) {
  const fields: Array<"name" | "company" | "contact" | "slot"> = ["name"];
  if (profile.kind === "product" || profile.captureFields.includes("company")) fields.push("company");
  fields.push("contact", "slot");
  return fields;
}

function missing(profile: PublicProfile, captured: CapturedDetails) {
  return required(profile).filter((field) => {
    if (field === "contact") return !captured.phone && !captured.email;
    return !captured[field];
  });
}

function ask(field: "name" | "company" | "contact" | "slot", captured: CapturedDetails, profile: PublicProfile) {
  const name = captured.name ? `, ${captured.name.split(" ")[0]}` : "";
  if (field === "name") return "I can sort that. Who should I say is calling?";
  if (field === "company") return `Thanks${name}. Which company are you with?`;
  if (field === "contact") return `What's the best phone number or email to reach you on${name}?`;
  const diary = planAllowsBooking(profile.plan, profile.kind)
    ? "I can put that in the diary."
    : "I can book a callback with the team.";
  return `${diary} What day and time suits you${name}?`;
}

function confirm(profile: PublicProfile, captured: CapturedDetails, updated: boolean) {
  const name = captured.name?.split(" ")[0] || "there";
  const when = captured.slot || "the time you gave";
  const contact = captured.email || captured.phone || "the details you shared";
  const company = captured.company ? ` for ${captured.company}` : "";
  if (updated) {
    return `Done, ${name}. I've moved that to ${when}. The team still has ${contact}. Anything else I can help with?`;
  }
  if (profile.kind === "product") {
    return `You're booked in, ${name}. I've got a PennyRocket demo callback${company} for ${when}, and I'll pass ${contact} to the team. You'll see the summary on screen when we hang up. Anything else I can help with?`;
  }
  if (!planAllowsBooking(profile.plan, profile.kind)) {
    return `You're booked in for a callback, ${name}. The team will ring you ${when} on ${contact}. Full diary booking is part of Plus and Unlimited, so I've saved this as a callback request. Anything else?`;
  }
  return `You're booked in, ${name}. That's ${when} with ${profile.businessName}${company}. We'll use ${contact} if anything changes. Anything else I can help with?`;
}

function formatHours(profile: PublicProfile) {
  const open = profile.hours.filter((hour) => !hour.closed);
  if (!open.length) return "The team hasn't published opening hours yet, but I can still take a message.";
  const same = open.every((hour) => hour.open === open[0].open && hour.close === open[0].close);
  const closed = profile.hours.filter((hour) => hour.closed).map((hour) => hour.day);
  if (same && open.length >= 5) {
    return `The team is in from ${open[0].day} to ${open[open.length - 1].day}, ${open[0].open} to ${open[0].close}${closed.length ? `, and shut on ${closed.join(" and ")}` : ""}. I answer the phone outside those hours too.`;
  }
  return open.map((hour) => `${hour.day} ${hour.open} to ${hour.close}`).join(", ");
}

function tokens(text: string) {
  const stop = new Set(["the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "is", "it", "you", "your", "we", "our", "do", "does", "can", "i", "me", "my", "with", "about", "what", "how", "please"]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !stop.has(word));
}

function bestFaq(text: string, faqs: FaqItem[]) {
  const wanted = tokens(text);
  if (!wanted.length) return null;
  let best: { faq: FaqItem; score: number } | null = null;
  for (const faq of faqs) {
    const questionTokens = new Set(tokens(faq.question));
    const have = new Set(tokens(`${faq.question} ${faq.answer}`));
    let score = 0;
    for (const word of wanted) {
      if (!have.has(word)) continue;
      score += word.length >= 4 ? 2 : 1;
      if (questionTokens.has(word) && word.length >= 4) score += 2;
    }
    if (!best || score > best.score) best = { faq, score };
  }
  if (best && best.score >= 2) return best.faq;
  return null;
}

function productAnswer(intent: string, text: string) {
  const plan = extractPlan(text);
  if (intent === "pricing" || plan) {
    if (plan === "lite") {
      return "Lite is thirty-nine pounds a month, excluding VAT, with thirty calls included and forty-nine pence for each call after that. You get a dedicated number, message taking, FAQ answers, and email summaries. Appointment booking starts on Plus. The first month is free, and you can cancel online.";
    }
    if (plan === "plus") {
      return "Plus is sixty-nine pounds a month, excluding VAT, with a hundred calls included and thirty-nine pence after that. It includes everything in Lite, plus appointment booking and Google Calendar, Outlook, Cal.com, and Calendly. The first month is free.";
    }
    if (plan === "unlimited") {
      return "Unlimited is ninety-nine pounds a month, excluding VAT, with no call cap. It includes appointment booking, the website call button, an API key, and CRM webhooks. The first month is free and you can cancel any time.";
    }
    return "There are three plans, all excluding VAT, with the first month free and no contract. Lite is thirty-nine pounds for thirty calls, then forty-nine pence a call. Plus is sixty-nine pounds for a hundred calls, then thirty-nine pence, and it adds appointment booking. Unlimited is ninety-nine pounds with unlimited calls, the website button, and API access. Which is closest to what you need?";
  }
  if (intent === "trial") {
    return "The first month is free on every plan, and there is no contract. Cancel from the dashboard before the month ends and you won't be billed. You can start in the setup wizard without a card on this workspace unless Stripe has been connected.";
  }
  if (intent === "number") {
    return "Yes, you keep the number customers already know. Forward it to your PennyRocket number. In the UK that is often star two one star, then the PennyRocket number, then hash. Cancel with hash two one hash, and check the exact steps with your current provider. The wizard writes this out for the number you are given.";
  }
  if (intent === "calendar") {
    return "Plus and Unlimited can book into Google Calendar, Outlook, Cal.com, and Calendly. You choose the hours that may be offered. In this demo I save the booking straight into the PennyRocket calendar, and the external calendar receives it once that account is connected in the dashboard.";
  }
  if (intent === "integration") {
    return "Unlimited includes a website call button, a workspace API key, and a webhook you can point at HubSpot, Salesforce, Zapier, or your own system. Every plan sends email summaries. I can book a setup call if you want someone to walk through the webhook payload.";
  }
  if (intent === "gdpr") {
    return "Yes. PennyRocket is built for UK GDPR. You choose which caller details are stored, transcripts stay in your workspace, and caller data is not sold. Audio recording stays off until a phone provider is connected, and callers should be told when it is on. Hosting can sit in the UK or EU. The GDPR page in the footer has the processor terms.";
  }
  if (intent === "recording") {
    return "Web calls store a transcript so you can read what was said. Audio recording is off unless Twilio is connected and you turn it on. If you do record audio, tell the caller at the start and decide how long you keep it. You can delete a transcript from the workspace if someone asks.";
  }
  if (intent === "summary") {
    return "When the call ends you get a summary with the caller's name, company, phone or email, what they wanted, a short recap, the sentiment, any time that was booked, and the full transcript. It is emailed to the address you set, and you can read the same note in the dashboard.";
  }
  if (intent === "voice") {
    return "You can choose Ava, Emily, Grace, James, or Amara. The previews are real neural recordings: Ava, Emily, and Grace are British women with different energy, James is a calm British man, and Amara speaks warm Nigerian English. Live replies use ElevenLabs or OpenAI when those keys are set, otherwise Microsoft neural voices where the server can reach them. The phone line uses Amazon Polly Neural for the same personas.";
  }
  if (intent === "language") {
    if (/\bfrench\b/i.test(text)) {
      return "Bonjour. Je peux prendre un message, et cette démo continue en anglais. I'll note a French preference for the team rather than pretend I can run the whole call in French.";
    }
    if (/\bwelsh\b/i.test(text)) {
      return "Helo. Gallaf gymryd neges, and I'll carry on in English in this demo. I can note that the caller prefers Welsh so a person follows up.";
    }
    if (/\bspanish\b/i.test(text)) {
      return "Hola. Puedo tomar un recado, and then I'll continue in English. I'll mark Spanish as the caller's preference.";
    }
    if (/\bpolish\b/i.test(text)) {
      return "Dzień dobry. Mogę przyjąć wiadomość, and I'll continue in English. I'll note Polish as the preferred language for the follow-up.";
    }
    return "I hold the conversation in English, with British voices as the default. If a caller prefers Welsh, French, Polish, Spanish, or another language, I note that and arrange a callback rather than pretend to be fluent. Five English voices are ready to preview now.";
  }
  if (intent === "setup") {
    return "You don't need a developer. The wizard is seven steps: plan, website, greeting, voice, tone and pronunciation, FAQs, then your phone forwarding. Most people finish it in under a minute, then land in the dashboard and can test the receptionist straight away.";
  }
  if (intent === "hours") {
    return "PennyRocket can answer twenty-four hours a day, or only out of hours while your team picks up during the day. You set that in the wizard. Callers still get a person when you add a fallback number for opening hours.";
  }
  if (intent === "fallback" || intent === "human") {
    return "If I'm not confident, I say so and offer a message or a callback. I won't invent a price or a policy you haven't given me. During opening hours I can pass the caller to the fallback number you set. I can book that callback for you now if you'd like.";
  }
  if (intent === "compare") {
    return "A phone menu makes people listen and press keys, and plenty hang up. I talk with them, answer from your notes, take a proper message, and book a time on Plus and Unlimited. They can still reach a person. There is no press-one tree unless you ask for one.";
  }
  if (intent === "about" || intent === "services") {
    return "PennyRocket is an AI receptionist for UK small and medium businesses. I answer calls, take messages, send a summary to your inbox, and book appointments on Plus and Unlimited. Setup takes about a minute, you can keep your existing number, and the first month is free.";
  }
  return null;
}

function businessAnswer(intent: string, text: string, profile: PublicProfile) {
  const faq = bestFaq(text, profile.faqs);
  if (faq && intent !== "hours" && intent !== "booking") {
    return `${faq.answer} I can book a time or take a message if that would help.`;
  }
  if (intent === "hours") return formatHours(profile);
  if (intent === "services" || intent === "about") {
    const services = profile.services.length ? profile.services.join(", ") : "the work described on the website";
    const note = profile.instructions ? ` ${profile.instructions.trim()}` : "";
    return `${profile.businessName}: ${profile.description} We can help with ${services}.${note} Would you like me to book a time or take a message?`;
  }
  if (intent === "pricing") {
    return `I don't have a price list I should quote on the phone for ${profile.businessName}. ${profile.policies || "The team will confirm fees on a callback."} I can take your name and the best time to ring you.`;
  }
  if (intent === "human" || intent === "fallback") {
    return `I can take a message and make sure someone at ${profile.businessName} calls you back. ${formatHours(profile)}`;
  }
  if (intent === "gdpr" || intent === "recording") {
    return profile.policies
      ? `${profile.policies} I only note the details the business has asked me to capture.`
      : `I only keep the details ${profile.businessName} has asked for, and the transcript stays in their PennyRocket workspace.`;
  }
  const service = profile.services.find((item) => text.toLowerCase().includes(item.toLowerCase().split(" ")[0]));
  if (service) {
    return `Yes, ${profile.businessName} can help with ${service}. ${profile.description} Would you like me to book a time?`;
  }
  if (faq) return faq.answer;
  return null;
}

function answerQuestion(text: string, profile: PublicProfile, state: EngineState) {
  if (/\b(card|cvv|password|sort code)\b/i.test(text) || text.includes("[card removed]")) {
    return "Please don't share card numbers, passwords, or bank details on this call. I don't need them, and I've put that aside. How else can I help?";
  }
  const intent = state.intent;
  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/i.test(text) && intent === "greeting") {
    return `Hello, you're through to ${profile.receptionistName} at ${profile.businessName}. How can I help?`;
  }
  if (intent === "thanks") return "You're welcome. Is there anything else you need?";
  if (intent === "bye") return "Lovely, thanks for calling. I'll leave the summary ready when you end the call. Goodbye.";
  if (/\b(your name|who am i speaking to|who are you)\b/i.test(text)) {
    return `I'm ${profile.receptionistName}, the AI receptionist for ${profile.businessName}. I can answer from the notes I've been given, take a message, or book a time.`;
  }
  if (profile.kind === "product") {
    const dedicated = productAnswer(intent, text);
    if (dedicated) return dedicated;
  } else {
    const dedicated = businessAnswer(intent, text, profile);
    if (dedicated) return dedicated;
  }
  const faq = bestFaq(text, profile.faqs);
  if (faq) return faq.answer;
  if (profile.kind === "product") {
    return "I can help with plans, the free month, keeping your number, calendars, GDPR, voices, and booking a demo. What would you like to cover, or shall I book a callback with the team?";
  }
  return `I don't have that detail confirmed for ${profile.businessName}, so I won't guess. I can take your name and number and ask the team to follow up. Would you like me to do that?`;
}

function suggestionsFor(profile: PublicProfile, booking: boolean) {
  if (booking) return ["Tomorrow at 10am", "Friday afternoon", "Use my email instead"];
  if (profile.kind === "product") {
    return [
      "What plans do you offer?",
      "Can I keep my existing number?",
      "Book a demo tomorrow morning",
      "Are you GDPR compliant?",
      "How do calendars work?",
    ];
  }
  return [
    "What services do you offer?",
    "What are your opening hours?",
    "I'd like to book an appointment",
    "Can I leave a message?",
  ];
}

function absorb(captured: CapturedDetails, text: string, aggressive: Partial<Record<"name" | "company" | "slot", boolean>>) {
  const email = extractEmail(text);
  const phone = extractPhone(text);
  const name = extractName(text, aggressive.name);
  const company = extractCompany(text, aggressive.company);
  const slot = extractSlot(text, aggressive.slot || isBookingIntent(text));
  if (email) captured.email = email;
  if (phone) captured.phone = phone;
  if (name) captured.name = name;
  if (company) captured.company = company;
  if (slot && (aggressive.slot || isBookingIntent(text))) captured.slot = slot;
}

export function receptionistTurn(messages: { role: "user" | "assistant"; content: string }[], profile: PublicProfile): EngineResult {
  const state = blankState();
  let expecting: ReturnType<typeof expectingFrom> = null;

  const cleaned = messages.map((message) => ({
    role: message.role,
    content: redactSensitive(message.content || ""),
  }));

  for (const message of cleaned) {
    if (message.role === "assistant") {
      if (/you're booked in/i.test(message.content)) state.alreadyConfirmed = true;
      expecting = expectingFrom(message.content);
      continue;
    }
    const text = message.content.trim();
    if (!text) continue;
    state.lastUser = text;
    const intent = classify(text);
    if (intent !== "unknown") state.intent = intent;
    if (text.match(/^(hi|hello|hey|good morning|good afternoon)\b/i)) state.intent = state.intent === "unknown" ? "greeting" : state.intent;
    if (/^\s*(thanks|thank you|cheers)\b/i.test(text) && text.length < 48) state.intent = "thanks";
    if (/^\s*(bye|goodbye|that's all|that is all)\b/i.test(text)) state.intent = "bye";
    const plan = extractPlan(text);
    if (plan) state.planInterest = plan;
    const sentiment = sentimentOf(text);
    if (sentiment !== "neutral") state.sentiment = sentiment;
    if (isBookingIntent(text)) {
      state.booking = true;
      state.captured.reason = state.captured.reason || text;
    }

    const interrupt = Boolean(expecting && looksLikeQuestion(text) && !extractEmail(text) && !extractPhone(text));
    state.interrupted = interrupt;
    absorb(state.captured, text, {
      name: expecting === "name",
      company: expecting === "company",
      slot: expecting === "slot" || isBookingIntent(text),
    });
    if (expecting === "company" && !state.captured.company && !interrupt) {
      const company = extractCompany(text, true);
      if (company) state.captured.company = company;
    }
    if (expecting === "slot" && !interrupt) {
      const slot = extractSlot(text, true);
      if (slot) state.captured.slot = slot;
    }
    if (expecting && !interrupt) expecting = null;

    if (state.alreadyConfirmed && /\b(change|move|instead|make it|actually|switch)\b/i.test(text)) {
      const slot = extractSlot(text, true);
      if (slot) {
        state.captured.slot = slot;
        state.slotUpdated = true;
        state.booking = true;
      }
    }
  }

  const captured = state.captured;
  const gaps = missing(profile, captured);
  state.bookingComplete = state.booking && gaps.length === 0;
  const justConfirmed = state.bookingComplete && !state.alreadyConfirmed && !state.interrupted;
  const base: EngineState = {
    intent: state.intent,
    booking: state.booking,
    bookingComplete: state.bookingComplete,
    slotUpdated: state.slotUpdated,
    alreadyConfirmed: state.alreadyConfirmed || justConfirmed,
    captured,
    sentiment: state.sentiment,
    planInterest: state.planInterest,
  };

  const bookingPayload = (): BookingDraft | null => {
    if (!state.bookingComplete) return null;
    const diary = planAllowsBooking(profile.plan, profile.kind);
    return {
      type: profile.kind === "product" ? "demo-booking" : diary ? "demo-booking" : "callback",
      status: diary ? "confirmed" : "pending",
      captured,
      update: state.alreadyConfirmed,
    };
  };

  if (!state.lastUser) {
    return {
      reply: profile.greeting,
      state: base,
      suggestions: suggestionsFor(profile, false),
      deterministic: true,
      booking: null,
    };
  }

  if (state.slotUpdated) {
    return {
      reply: confirm(profile, captured, true),
      state: base,
      suggestions: suggestionsFor(profile, false),
      deterministic: true,
      booking: bookingPayload(),
    };
  }

  if (justConfirmed) {
    return {
      reply: confirm(profile, captured, false),
      state: base,
      suggestions: suggestionsFor(profile, false),
      deterministic: true,
      booking: bookingPayload(),
    };
  }

  if (state.booking && !state.bookingComplete && !state.interrupted) {
    const next = gaps[0];
    return {
      reply: ask(next, captured, profile),
      state: base,
      suggestions: suggestionsFor(profile, true),
      deterministic: true,
      booking: null,
    };
  }

  if (state.interrupted && state.booking && !state.bookingComplete) {
    const answer = answerQuestion(state.lastUser, profile, base);
    const next = gaps[0];
    return {
      reply: `${answer} ${ask(next, captured, profile)}`,
      state: base,
      suggestions: suggestionsFor(profile, true),
      deterministic: true,
      booking: null,
    };
  }

  if (isBookingIntent(state.lastUser) && !state.bookingComplete) {
    const next = gaps[0];
    return {
      reply: ask(next, captured, profile),
      state: { ...base, booking: true },
      suggestions: suggestionsFor(profile, true),
      deterministic: true,
      booking: null,
    };
  }

  const reply = answerQuestion(state.lastUser, profile, base);
  const offerBooking = /\b(book|callback|message)\b/i.test(reply) && profile.kind === "business";
  return {
    reply,
    state: base,
    suggestions: suggestionsFor(profile, offerBooking),
    deterministic: state.intent === "bye" || state.intent === "thanks" || state.intent === "greeting",
    booking: null,
  };
}

export function summariseCall(
  messages: { role: "user" | "assistant"; content: string; at?: string }[],
  profile: PublicProfile,
  meta: { startedAt: string; durationSec: number; source: string },
) {
  const result = receptionistTurn(messages, profile);
  const captured = result.state.captured;
  const intent = intentLabel(result.state.intent === "unknown" && result.state.booking ? "booking" : result.state.intent);
  const caller = captured.name || "The caller";
  const bits = [
    `${caller} called ${profile.businessName}.`,
    captured.reason ? `They wanted help with: ${captured.reason.replace(/\s+/g, " ").slice(0, 180)}` : `The call was about ${intent.toLowerCase()}.`,
    result.state.bookingComplete && captured.slot ? `A time was saved: ${captured.slot}.` : "No time was booked.",
  ];
  const summary = bits.join(" ");
  const when = new Date(meta.startedAt);
  const whenLabel = Number.isNaN(when.getTime())
    ? meta.startedAt
    : new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Europe/London",
      }).format(when);
  const transcript = messages
    .map((message) => `${message.role === "assistant" ? profile.receptionistName : "Caller"}: ${message.content}`)
    .join("\n");
  const emailPreview = [
    `Subject: New call — ${captured.name || "Unknown caller"} — ${intent}`,
    "",
    `PennyRocket call summary`,
    `Business: ${profile.businessName}`,
    `When: ${whenLabel}`,
    `Duration: ${meta.durationSec}s`,
    `Source: ${meta.source}`,
    `Caller: ${captured.name || "Not given"}`,
    `Company: ${captured.company || "Not given"}`,
    `Phone: ${captured.phone || "Not given"}`,
    `Email: ${captured.email || "Not given"}`,
    `Intent: ${intent}`,
    `Sentiment: ${result.state.sentiment}`,
    `Booked: ${captured.slot || "Nothing booked"}`,
    "",
    "Summary:",
    summary,
    "",
    "Transcript:",
    transcript || "(no transcript)",
  ].join("\n");

  return { summary, emailPreview, state: result.state, intent };
}
