export type PlanId = "lite" | "plus" | "unlimited";

export type VoiceId = "ava" | "emily" | "grace" | "james" | "amara";

export interface Pronunciation {
  word: string;
  say: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface BusinessHour {
  day: string;
  closed: boolean;
  open: string;
  close: string;
}

export interface CalendarIntegrations {
  google: boolean;
  outlook: boolean;
  calcom: boolean;
  calendly: boolean;
}

export interface Receptionist {
  id: string;
  userId: string | null;
  kind: "product" | "business";
  sample: boolean;
  businessName: string;
  websiteUrl: string;
  description: string;
  services: string[];
  plan: PlanId;
  greeting: string;
  summaryEmail: string;
  receptionistName: string;
  voiceId: VoiceId;
  tone: string;
  instructions: string;
  pronunciations: Pronunciation[];
  faqs: FaqItem[];
  policies: string;
  captureFields: string[];
  existingPhone: string;
  pennyrocketNumber: string;
  forwardingNotes: string;
  hours: BusinessHour[];
  calendars: CalendarIntegrations;
  webhookUrl: string;
  apiKey: string;
  timezone: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicProfile {
  id: string;
  kind: "product" | "business";
  businessName: string;
  websiteUrl: string;
  description: string;
  services: string[];
  plan: PlanId;
  greeting: string;
  receptionistName: string;
  voiceId: VoiceId;
  tone: string;
  instructions: string;
  pronunciations: Pronunciation[];
  faqs: FaqItem[];
  policies: string;
  captureFields: string[];
  hours: BusinessHour[];
  calendars: CalendarIntegrations;
  pennyrocketNumber: string;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
  at?: string;
}

export interface CapturedDetails {
  name?: string;
  company?: string;
  phone?: string;
  email?: string;
  slot?: string;
  reason?: string;
}

export interface EngineState {
  intent: string;
  booking: boolean;
  bookingComplete: boolean;
  slotUpdated: boolean;
  alreadyConfirmed: boolean;
  captured: CapturedDetails;
  sentiment: "positive" | "neutral" | "negative";
  planInterest?: PlanId;
}

export interface BookingDraft {
  type: "demo-booking" | "callback" | "message";
  status: "confirmed" | "pending";
  captured: CapturedDetails;
  update: boolean;
}

export interface EngineResult {
  reply: string;
  state: EngineState;
  suggestions: string[];
  deterministic: boolean;
  booking: BookingDraft | null;
}

export interface CallRecord {
  id: string;
  conversationId: string;
  receptionistId: string;
  source: "marketing-demo" | "dashboard-test" | "widget" | "twilio";
  startedAt: string;
  endedAt: string;
  durationSec: number;
  voiceId: string;
  callerName?: string;
  callerCompany?: string;
  callerPhone?: string;
  callerEmail?: string;
  intent: string;
  sentiment: "positive" | "neutral" | "negative";
  bookedSlot?: string;
  transcript: ChatTurn[];
  summary: string;
  emailPreview: string;
  createdAt: string;
}

export interface Lead {
  id: string;
  type: "callback" | "trial" | "demo-booking" | "message";
  status: "new" | "contacted" | "closed";
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  preferredTime?: string;
  plan?: PlanId;
  message?: string;
  source: string;
  conversationId?: string;
  receptionistId?: string;
  createdAt: string;
}

export interface Appointment {
  id: string;
  receptionistId: string;
  leadId?: string;
  conversationId?: string;
  callerName: string;
  company?: string;
  email?: string;
  phone?: string;
  slot: string;
  service?: string;
  status: "confirmed" | "pending" | "cancelled";
  source: string;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: "owner" | "customer";
  pinHash?: string;
  activeReceptionistId?: string;
  createdAt: string;
}

export interface Session {
  token: string;
  userId: string;
  createdAt: string;
}

export interface WebhookTest {
  id: string;
  receptionistId: string;
  url: string;
  status?: number;
  ok: boolean;
  responseSnippet: string;
  createdAt: string;
}

export interface BillingEvent {
  id: string;
  type: string;
  summary: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  email: string;
  plan: PlanId | null;
  status: string;
  currentPeriodEnd: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TwilioCall {
  callSid: string;
  receptionistId: string;
  from?: string;
  messages: ChatTurn[];
  updatedAt: string;
}

export interface DB {
  version: 1;
  users: User[];
  sessions: Session[];
  receptionists: Receptionist[];
  calls: CallRecord[];
  leads: Lead[];
  appointments: Appointment[];
  webhookTests: WebhookTest[];
  billingEvents: BillingEvent[];
  twilioCalls: TwilioCall[];
  subscriptions: Subscription[];
}

export const CAPTURE_FIELDS = [
  "name",
  "company",
  "phone",
  "email",
  "reason",
  "address",
  "account number",
] as const;

export const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export function defaultHours(): BusinessHour[] {
  return WEEKDAYS.map((day) => ({
    day,
    closed: day === "Saturday" || day === "Sunday",
    open: "09:00",
    close: "17:30",
  }));
}

export function toPublic(r: Receptionist): PublicProfile {
  return {
    id: r.id,
    kind: r.kind,
    businessName: r.businessName,
    websiteUrl: r.websiteUrl,
    description: r.description,
    services: r.services,
    plan: r.plan,
    greeting: r.greeting,
    receptionistName: r.receptionistName,
    voiceId: r.voiceId,
    tone: r.tone,
    instructions: r.instructions,
    pronunciations: r.pronunciations,
    faqs: r.faqs,
    policies: r.policies,
    captureFields: r.captureFields,
    hours: r.hours,
    calendars: r.calendars,
    pennyrocketNumber: r.pennyrocketNumber,
  };
}
