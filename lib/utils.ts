import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function uid(prefix: string) {
  return `${prefix}_${randomBytes(8).toString("hex")}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function hashPin(pin: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 32).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPin(pin: string, stored: string) {
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const next = scryptSync(pin, salt, 32);
  const current = Buffer.from(hash, "hex");
  if (current.length !== next.length) return false;
  return timingSafeEqual(current, next);
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  if (left.length !== right.length) {
    timingSafeEqual(left, left);
    return false;
  }
  return timingSafeEqual(left, right);
}

export function makePin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function redactSensitive(text: string) {
  return text
    .replace(/\b(?:\d[ -]*?){13,19}\b/g, "[card removed]")
    .replace(/\b\d{3}\s?\d{2}\s?\d{4}\b/g, (match) => {
      const digits = match.replace(/\s/g, "");
      if (digits.length === 9) return "[id removed]";
      return match;
    });
}

export function clip(text: string, max = 280) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trim()}…`;
}

export function formatWhen(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/London",
  }).format(date);
}

export function formatDuration(seconds: number) {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  if (m === 0) return `${s}s`;
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

export function apiKey() {
  return `pr_live_${randomBytes(16).toString("hex")}`;
}

export function pennyrocketNumber(seed: string) {
  const digest = createHash("sha256").update(seed).digest();
  const n = 1000 + (digest.readUInt16BE(0) % 9000);
  const m = 1000 + (digest.readUInt16BE(2) % 9000);
  return `0333 ${String(n).slice(0, 3)} ${String(m).slice(0, 4)}`;
}

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

export function clientIp(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "local";
  return req.headers.get("x-real-ip") || "local";
}

export function intentLabel(intent: string) {
  const labels: Record<string, string> = {
    pricing: "Pricing",
    trial: "Free trial",
    number: "Keep existing number",
    calendar: "Calendar booking",
    integration: "Integrations",
    gdpr: "GDPR",
    recording: "Call recording",
    summary: "Call summaries",
    voice: "Voices",
    language: "Languages",
    setup: "Setup",
    hours: "Opening hours",
    fallback: "Fallback to a person",
    compare: "Compared with a phone menu",
    booking: "Booking",
    about: "About the business",
    services: "Services",
    greeting: "Greeting",
    thanks: "Thanks",
    bye: "End of call",
    human: "Asked for a person",
    unknown: "General enquiry",
  };
  return labels[intent] || "General enquiry";
}
