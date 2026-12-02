import type {
  Appointment,
  BillingEvent,
  BusinessHour,
  CalendarIntegrations,
  CallRecord,
  ChatTurn,
  DB,
  FaqItem,
  Lead,
  PlanId,
  Pronunciation,
  Receptionist,
  Session,
  Subscription,
  TwilioCall,
  User,
  VoiceId,
  WebhookTest,
} from "./types";
import { defaultHours } from "./types";

type Row = Record<string, unknown>;

const VOICES = new Set(["ava", "emily", "grace", "james", "amara"]);
const PLANS = new Set(["lite", "plus", "unlimited"]);

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function bool(value: unknown, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

function list<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}

function plan(value: unknown): PlanId {
  return PLANS.has(String(value)) ? (String(value) as PlanId) : "plus";
}

function voice(value: unknown): VoiceId {
  return VOICES.has(String(value)) ? (String(value) as VoiceId) : "ava";
}

function calendars(value: unknown): CalendarIntegrations {
  const row = object(value);
  return {
    google: Boolean(row.google),
    outlook: Boolean(row.outlook),
    calcom: Boolean(row.calcom),
    calendly: Boolean(row.calendly),
  };
}

function hours(value: unknown): BusinessHour[] {
  const rows = list<BusinessHour>(value);
  if (!rows.length) return defaultHours();
  return defaultHours().map((fallback) => {
    const found = rows.find((hour) => hour?.day === fallback.day);
    if (!found) return fallback;
    return {
      day: fallback.day,
      closed: Boolean(found.closed),
      open: /^\d{2}:\d{2}$/.test(String(found.open || "")) ? String(found.open) : fallback.open,
      close: /^\d{2}:\d{2}$/.test(String(found.close || "")) ? String(found.close) : fallback.close,
    };
  });
}

export function leadTypeToDb(type: Lead["type"]) {
  if (type === "trial") return "trial_signup";
  if (type === "demo-booking") return "demo_call";
  return type;
}

export function leadTypeFromDb(type: unknown): Lead["type"] {
  if (type === "trial_signup") return "trial";
  if (type === "demo_call") return "demo-booking";
  if (type === "message" || type === "callback") return type;
  return "callback";
}

export function receptionistToRow(receptionist: Receptionist): Row {
  return {
    id: receptionist.id,
    user_id: receptionist.userId,
    kind: receptionist.kind,
    sample: receptionist.sample,
    business_name: receptionist.businessName,
    website_url: receptionist.websiteUrl,
    description: receptionist.description,
    services: receptionist.services,
    plan_tier: receptionist.plan,
    greeting: receptionist.greeting,
    summary_email: receptionist.summaryEmail,
    receptionist_name: receptionist.receptionistName,
    voice: receptionist.voiceId,
    tone: receptionist.tone,
    instructions: receptionist.instructions,
    pronunciation_rules: receptionist.pronunciations,
    faqs_policies: { faqs: receptionist.faqs, policies: receptionist.policies },
    capture_fields: receptionist.captureFields,
    existing_phone: receptionist.existingPhone,
    forwarding_number: receptionist.pennyrocketNumber,
    forwarding_notes: receptionist.forwardingNotes,
    hours: receptionist.hours,
    calendar_integrations: receptionist.calendars,
    webhook_url: receptionist.webhookUrl,
    api_key: receptionist.apiKey,
    timezone: receptionist.timezone,
    active: receptionist.active,
    created_at: receptionist.createdAt,
    updated_at: receptionist.updatedAt,
  };
}

export function receptionistFromRow(row: Row): Receptionist {
  const knowledge = object(row.faqs_policies);
  return {
    id: text(row.id),
    userId: row.user_id ? text(row.user_id) : null,
    kind: row.kind === "product" ? "product" : "business",
    sample: bool(row.sample),
    businessName: text(row.business_name, "Receptionist"),
    websiteUrl: text(row.website_url),
    description: text(row.description),
    services: list<string>(row.services).map((item) => String(item)),
    plan: plan(row.plan_tier),
    greeting: text(row.greeting),
    summaryEmail: text(row.summary_email),
    receptionistName: text(row.receptionist_name, "Ava"),
    voiceId: voice(row.voice),
    tone: text(row.tone, "Warm"),
    instructions: text(row.instructions),
    pronunciations: list<Pronunciation>(row.pronunciation_rules),
    faqs: list<FaqItem>(knowledge.faqs),
    policies: text(knowledge.policies),
    captureFields: list<string>(row.capture_fields).map((item) => String(item)),
    existingPhone: text(row.existing_phone),
    pennyrocketNumber: text(row.forwarding_number),
    forwardingNotes: text(row.forwarding_notes),
    hours: hours(row.hours),
    calendars: calendars(row.calendar_integrations),
    webhookUrl: text(row.webhook_url),
    apiKey: text(row.api_key),
    timezone: text(row.timezone, "Europe/London"),
    active: bool(row.active, true),
    createdAt: text(row.created_at, new Date().toISOString()),
    updatedAt: text(row.updated_at, new Date().toISOString()),
  };
}

export function callToRow(call: CallRecord): Row {
  return {
    id: call.id,
    receptionist_id: call.receptionistId,
    conversation_id: call.conversationId,
    source: call.source,
    caller_name: call.callerName || null,
    caller_company: call.callerCompany || null,
    caller_phone: call.callerPhone || null,
    caller_email: call.callerEmail || null,
    duration_seconds: call.durationSec,
    intent: call.intent,
    sentiment: call.sentiment,
    summary: call.summary,
    transcript: call.transcript,
    captured_fields: {
      name: call.callerName || null,
      company: call.callerCompany || null,
      phone: call.callerPhone || null,
      email: call.callerEmail || null,
      slot: call.bookedSlot || null,
    },
    email_summary_preview: call.emailPreview,
    booked_slot: call.bookedSlot || null,
    voice_id: call.voiceId,
    started_at: call.startedAt,
    ended_at: call.endedAt,
    created_at: call.createdAt,
  };
}

export function callFromRow(row: Row): CallRecord {
  const captured = object(row.captured_fields);
  const sentiment = row.sentiment === "positive" || row.sentiment === "negative" ? row.sentiment : "neutral";
  return {
    id: text(row.id),
    conversationId: text(row.conversation_id),
    receptionistId: text(row.receptionist_id),
    source: (["marketing-demo", "dashboard-test", "widget", "twilio"].includes(String(row.source))
      ? String(row.source)
      : "marketing-demo") as CallRecord["source"],
    startedAt: text(row.started_at, text(row.created_at)),
    endedAt: text(row.ended_at, text(row.created_at)),
    durationSec: Number(row.duration_seconds) || 0,
    voiceId: text(row.voice_id, "ava"),
    callerName: text(row.caller_name) || text(captured.name) || undefined,
    callerCompany: text(row.caller_company) || text(captured.company) || undefined,
    callerPhone: text(row.caller_phone) || text(captured.phone) || undefined,
    callerEmail: text(row.caller_email) || text(captured.email) || undefined,
    intent: text(row.intent, "General enquiry"),
    sentiment,
    bookedSlot: text(row.booked_slot) || text(captured.slot) || undefined,
    transcript: list<ChatTurn>(row.transcript),
    summary: text(row.summary),
    emailPreview: text(row.email_summary_preview),
    createdAt: text(row.created_at),
  };
}

export function leadToRow(lead: Lead): Row {
  return {
    id: lead.id,
    type: leadTypeToDb(lead.type),
    plan_tier: lead.plan || null,
    name: lead.name,
    company: lead.company || null,
    email: lead.email || null,
    phone: lead.phone || null,
    preferred_time: lead.preferredTime || null,
    notes: lead.message || null,
    status: lead.status,
    source: lead.source,
    conversation_id: lead.conversationId || null,
    receptionist_id: lead.receptionistId || null,
    created_at: lead.createdAt,
  };
}

export function leadFromRow(row: Row): Lead {
  const status = row.status === "contacted" || row.status === "closed" ? row.status : "new";
  return {
    id: text(row.id),
    type: leadTypeFromDb(row.type),
    status,
    name: text(row.name),
    company: text(row.company) || undefined,
    email: text(row.email) || undefined,
    phone: text(row.phone) || undefined,
    preferredTime: text(row.preferred_time) || undefined,
    plan: row.plan_tier ? plan(row.plan_tier) : undefined,
    message: text(row.notes) || undefined,
    source: text(row.source, "Website"),
    conversationId: text(row.conversation_id) || undefined,
    receptionistId: text(row.receptionist_id) || undefined,
    createdAt: text(row.created_at),
  };
}

export function appointmentToRow(
  appointment: Appointment,
  extra: { callId?: string | null; calendarProvider?: string | null } = {},
): Row {
  return {
    id: appointment.id,
    receptionist_id: appointment.receptionistId,
    call_id: extra.callId || null,
    lead_id: appointment.leadId || null,
    conversation_id: appointment.conversationId || null,
    caller_name: appointment.callerName,
    caller_phone: appointment.phone || null,
    caller_email: appointment.email || null,
    company: appointment.company || null,
    scheduled_for: appointment.slot,
    notes: appointment.service || null,
    status: appointment.status,
    calendar_provider: extra.calendarProvider || null,
    source: appointment.source,
    created_at: appointment.createdAt,
  };
}

export function appointmentFromRow(row: Row): Appointment {
  const status = row.status === "pending" || row.status === "cancelled" ? row.status : "confirmed";
  return {
    id: text(row.id),
    receptionistId: text(row.receptionist_id),
    leadId: text(row.lead_id) || undefined,
    conversationId: text(row.conversation_id) || undefined,
    callerName: text(row.caller_name),
    company: text(row.company) || undefined,
    email: text(row.caller_email) || undefined,
    phone: text(row.caller_phone) || undefined,
    slot: text(row.scheduled_for),
    service: text(row.notes) || undefined,
    status,
    source: text(row.source),
    createdAt: text(row.created_at),
  };
}

export function userToRow(user: User): Row {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    pin_hash: user.pinHash || null,
    active_receptionist_id: user.activeReceptionistId || null,
    created_at: user.createdAt,
  };
}

export function userFromRow(row: Row): User {
  return {
    id: text(row.id),
    name: text(row.name),
    email: text(row.email).toLowerCase(),
    role: row.role === "owner" ? "owner" : "customer",
    pinHash: text(row.pin_hash) || undefined,
    activeReceptionistId: text(row.active_receptionist_id) || undefined,
    createdAt: text(row.created_at),
  };
}

export function sessionToRow(session: Session): Row {
  return { token: session.token, user_id: session.userId, created_at: session.createdAt };
}

export function sessionFromRow(row: Row): Session {
  return { token: text(row.token), userId: text(row.user_id), createdAt: text(row.created_at) };
}

export function webhookToRow(test: WebhookTest): Row {
  return {
    id: test.id,
    receptionist_id: test.receptionistId,
    url: test.url,
    status: test.status ?? null,
    ok: test.ok,
    response_snippet: test.responseSnippet,
    created_at: test.createdAt,
  };
}

export function webhookFromRow(row: Row): WebhookTest {
  return {
    id: text(row.id),
    receptionistId: text(row.receptionist_id),
    url: text(row.url),
    status: row.status == null ? undefined : Number(row.status),
    ok: bool(row.ok),
    responseSnippet: text(row.response_snippet),
    createdAt: text(row.created_at),
  };
}

export function billingToRow(event: BillingEvent): Row {
  return { id: event.id, type: event.type, summary: event.summary, created_at: event.createdAt };
}

export function billingFromRow(row: Row): BillingEvent {
  return { id: text(row.id), type: text(row.type), summary: text(row.summary), createdAt: text(row.created_at) };
}

export function twilioToRow(call: TwilioCall): Row {
  return {
    call_sid: call.callSid,
    receptionist_id: call.receptionistId,
    from_number: call.from || null,
    messages: call.messages,
    updated_at: call.updatedAt,
  };
}

export function twilioFromRow(row: Row): TwilioCall {
  return {
    callSid: text(row.call_sid),
    receptionistId: text(row.receptionist_id),
    from: text(row.from_number) || undefined,
    messages: list<ChatTurn>(row.messages),
    updatedAt: text(row.updated_at),
  };
}

export function calendarProviderFor(receptionist: Receptionist | undefined) {
  if (!receptionist) return null;
  const enabled = (Object.entries(receptionist.calendars) as Array<[string, boolean]>).find(([, on]) => on);
  return enabled ? enabled[0] : null;
}

export function subscriptionToRow(subscription: Subscription): Row {
  return {
    id: subscription.id,
    stripe_customer_id: subscription.stripeCustomerId || null,
    stripe_subscription_id: subscription.stripeSubscriptionId,
    email: subscription.email || null,
    plan_tier: subscription.plan,
    status: subscription.status,
    current_period_end: subscription.currentPeriodEnd,
    created_at: subscription.createdAt,
    updated_at: subscription.updatedAt,
  };
}

export function subscriptionFromRow(row: Row): Subscription {
  const planTier = row.plan_tier;
  const plan = planTier === "lite" || planTier === "plus" || planTier === "unlimited" ? planTier : null;
  return {
    id: text(row.id),
    stripeCustomerId: text(row.stripe_customer_id),
    stripeSubscriptionId: text(row.stripe_subscription_id),
    email: text(row.email),
    plan,
    status: text(row.status, "incomplete"),
    currentPeriodEnd: text(row.current_period_end) || null,
    createdAt: text(row.created_at),
    updatedAt: text(row.updated_at),
  };
}

export function dbFromRows(input: {
  users: Row[];
  receptionists: Row[];
  sessions: Row[];
  calls: Row[];
  leads: Row[];
  appointments: Row[];
  webhookTests: Row[];
  billingEvents: Row[];
  twilioCalls: Row[];
  subscriptions?: Row[];
}): DB {
  return {
    version: 1,
    users: input.users.map(userFromRow),
    sessions: input.sessions.map(sessionFromRow),
    receptionists: input.receptionists.map(receptionistFromRow),
    calls: input.calls.map(callFromRow),
    leads: input.leads.map(leadFromRow),
    appointments: input.appointments.map(appointmentFromRow),
    webhookTests: input.webhookTests.map(webhookFromRow),
    billingEvents: input.billingEvents.map(billingFromRow),
    twilioCalls: input.twilioCalls.map(twilioFromRow),
    subscriptions: (input.subscriptions || []).map(subscriptionFromRow),
  };
}
