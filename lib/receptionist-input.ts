import type { BusinessHour, CalendarIntegrations, PlanId, Pronunciation, Receptionist, VoiceId } from "./types";
import { CAPTURE_FIELDS, defaultHours } from "./types";
import { isEmail, pennyrocketNumber } from "./utils";

const PLANS = new Set(["lite", "plus", "unlimited"]);
const VOICES = new Set(["ava", "emily", "grace", "james", "amara"]);
const TONES = new Set(["Professional", "Warm", "Calm", "Upbeat", "Formal"]);

function text(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function longText(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.trim().slice(0, max);
}

function stringList(value: unknown, maxItems: number, maxLen: number) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => text(item, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export function sanitizeReceptionist(input: unknown, base: Receptionist): { ok: true; value: Receptionist } | { ok: false; error: string } {
  if (!input || typeof input !== "object") return { ok: false, error: "Missing receptionist details." };
  const body = input as Record<string, unknown>;
  const businessName = text(body.businessName, 80);
  if (businessName.length < 2) return { ok: false, error: "Add the business name." };
  const summaryEmail = text(body.summaryEmail, 120);
  if (!isEmail(summaryEmail)) return { ok: false, error: "Add a valid email for call summaries." };
  const greeting = longText(body.greeting, 500);
  if (greeting.length < 8) return { ok: false, error: "Add the opening greeting." };
  const receptionistName = text(body.receptionistName, 40);
  if (receptionistName.length < 2) return { ok: false, error: "Give the receptionist a name." };
  const voiceId = text(body.voiceId, 20) as VoiceId;
  if (!VOICES.has(voiceId)) return { ok: false, error: "Choose one of the five voices." };
  const plan = text(body.plan, 20) as PlanId;
  if (!PLANS.has(plan)) return { ok: false, error: "Choose Lite, Plus, or Unlimited." };
  const tone = text(body.tone, 40);
  if (!TONES.has(tone)) return { ok: false, error: "Choose a tone." };

  const faqs = Array.isArray(body.faqs)
    ? body.faqs
        .map((item, index) => {
          if (!item || typeof item !== "object") return null;
          const faq = item as Record<string, unknown>;
          const question = text(faq.question, 180);
          const answer = longText(faq.answer, 600);
          if (!question || !answer) return null;
          return { id: text(faq.id, 40) || `faq_${index + 1}`, question, answer };
        })
        .filter((item): item is { id: string; question: string; answer: string } => Boolean(item))
        .slice(0, 40)
    : [];

  const pronunciations: Pronunciation[] = Array.isArray(body.pronunciations)
    ? body.pronunciations
        .map((item) => {
          if (!item || typeof item !== "object") return null;
          const row = item as Record<string, unknown>;
          const word = text(row.word, 40);
          const say = text(row.say, 80);
          if (!word || !say) return null;
          return { word, say };
        })
        .filter((item): item is Pronunciation => Boolean(item))
        .slice(0, 30)
    : [];

  const hours: BusinessHour[] = defaultHours().map((fallback) => {
    if (!Array.isArray(body.hours)) return fallback;
    const found = body.hours.find((item) => item && typeof item === "object" && (item as BusinessHour).day === fallback.day) as
      | BusinessHour
      | undefined;
    if (!found) return fallback;
    const open = /^\d{2}:\d{2}$/.test(String(found.open || "")) ? String(found.open) : fallback.open;
    const close = /^\d{2}:\d{2}$/.test(String(found.close || "")) ? String(found.close) : fallback.close;
    return { day: fallback.day, closed: Boolean(found.closed), open, close };
  });

  const calendarInput = (body.calendars || {}) as Partial<CalendarIntegrations>;
  const calendars: CalendarIntegrations = {
    google: Boolean(calendarInput.google),
    outlook: Boolean(calendarInput.outlook),
    calcom: Boolean(calendarInput.calcom),
    calendly: Boolean(calendarInput.calendly),
  };
  if (plan === "lite") {
    calendars.google = false;
    calendars.outlook = false;
    calendars.calcom = false;
    calendars.calendly = false;
  }

  const webhookUrl = text(body.webhookUrl, 300);
  if (webhookUrl) {
    try {
      const url = new URL(webhookUrl);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        return { ok: false, error: "Webhook addresses must start with http:// or https://." };
      }
    } catch {
      return { ok: false, error: "That webhook address is not a valid URL." };
    }
  }

  const captureFields = stringList(body.captureFields, 8, 40).filter((field) =>
    (CAPTURE_FIELDS as readonly string[]).includes(field),
  );
  if (!captureFields.includes("name")) captureFields.unshift("name");

  const websiteUrl = text(body.websiteUrl, 300);

  return {
    ok: true,
    value: {
      ...base,
      businessName,
      websiteUrl,
      description: longText(body.description, 1200),
      services: stringList(body.services, 12, 60),
      plan,
      greeting,
      summaryEmail,
      receptionistName,
      voiceId,
      tone,
      instructions: longText(body.instructions, 800),
      pronunciations,
      faqs,
      policies: longText(body.policies, 800),
      captureFields,
      existingPhone: text(body.existingPhone, 40),
      pennyrocketNumber: base.pennyrocketNumber || pennyrocketNumber(base.id),
      forwardingNotes: longText(body.forwardingNotes, 500),
      hours,
      calendars,
      webhookUrl: plan === "unlimited" || base.kind === "product" ? webhookUrl : base.webhookUrl,
      timezone: "Europe/London",
      active: true,
      updatedAt: new Date().toISOString(),
    },
  };
}
