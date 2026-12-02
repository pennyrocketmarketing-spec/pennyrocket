import { mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "fs";
import path from "path";
import type { DB } from "./types";
import { createSeed } from "./seed";
import { paymentLinksConfigured, stripeWebhookConfigured } from "./payments";
import { pingSupabase, supabaseConfig } from "./supabase";
import { loadSupabaseDb, saveSupabaseDb } from "./supabase-store";

type StoreMode = "file" | "memory" | "supabase";

let memory: DB | null = null;
let mode: StoreMode | null = null;
let directory: string | null = null;
let chain: Promise<unknown> = Promise.resolve();

function canWrite(dir: string) {
  try {
    mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, ".write-test");
    writeFileSync(probe, "ok");
    unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveStore() {
  if (mode) return;
  if (supabaseConfig().configured) {
    mode = "supabase";
    return;
  }
  const preferred = process.env.PENNYROCKET_DATA_DIR;
  const candidates = [
    preferred,
    process.env.VERCEL ? path.join("/tmp", "pennyrocket") : path.join(process.cwd(), "data"),
    path.join("/tmp", "pennyrocket"),
  ].filter((value): value is string => Boolean(value));

  for (const dir of candidates) {
    if (canWrite(dir)) {
      directory = dir;
      mode = "file";
      return;
    }
  }
  mode = "memory";
  memory = createSeed();
}

function filePath() {
  resolveStore();
  return directory ? path.join(directory, "db.json") : null;
}

function readDb(): DB {
  resolveStore();
  if (mode === "memory") {
    if (!memory) memory = createSeed();
    return memory;
  }
  const file = filePath();
  if (!file) {
    memory = createSeed();
    mode = "memory";
    return memory;
  }
  try {
    const raw = readFileSync(file, "utf8");
    const parsed = JSON.parse(raw) as DB;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.receptionists)) {
      throw new Error("invalid store");
    }
    parsed.webhookTests ||= [];
    parsed.billingEvents ||= [];
    parsed.twilioCalls ||= [];
    parsed.users ||= [];
    parsed.sessions ||= [];
    parsed.subscriptions ||= [];
    return parsed;
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code && code !== "ENOENT") {
      console.warn("[pennyrocket] recreating unreadable store", code);
    }
    const seeded = createSeed();
    writeDb(seeded);
    return seeded;
  }
}

function writeDb(db: DB) {
  resolveStore();
  if (mode === "memory" || !directory) {
    memory = db;
    mode = "memory";
    return;
  }
  const file = path.join(directory, "db.json");
  const tmp = path.join(directory, "db.json.tmp");
  writeFileSync(tmp, JSON.stringify(db, null, 2));
  renameSync(tmp, file);
}

export function getStoreInfo() {
  resolveStore();
  return {
    mode: mode || "memory",
    directory,
    llm: Boolean(process.env.OPENAI_API_KEY),
    tts: Boolean(process.env.ELEVENLABS_API_KEY),
    twilio: Boolean(process.env.TWILIO_AUTH_TOKEN),
    stripe: paymentLinksConfigured(),
    stripeBilling: {
      paymentLinksConfigured: paymentLinksConfigured(),
      webhookConfigured: stripeWebhookConfigured(),
    },
    locked: Boolean(process.env.PENNYROCKET_DASHBOARD_PASSWORD),
    databaseUrlPresent: Boolean(process.env.DATABASE_URL),
    supabaseConfigured: supabaseConfig().configured,
  };
}

export async function probeStore() {
  const info = getStoreInfo();
  if (!info.supabaseConfigured) {
    return { ...info, supabaseConnected: false, supabaseReason: null as string | null };
  }
  const ping = await pingSupabase();
  return { ...info, supabaseConnected: ping.connected, supabaseReason: ping.reason };
}

export function withDb<T>(fn: (db: DB) => T | Promise<T>, write = false): Promise<T> {
  const run = chain.then(async () => {
    if (supabaseConfig().configured) {
      const db = await loadSupabaseDb();
      const result = await fn(db);
      if (write) {
        trimDb(db);
        await saveSupabaseDb(db);
      }
      return result;
    }
    const db = readDb();
    const result = await fn(db);
    if (write) {
      trimDb(db);
      writeDb(db);
    }
    return result;
  });
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function trimDb(db: DB) {
  if (db.calls.length > 500) db.calls = db.calls.slice(-500);
  if (db.leads.length > 500) db.leads = db.leads.slice(-500);
  if (db.sessions.length > 200) db.sessions = db.sessions.slice(-200);
  if (db.webhookTests.length > 50) db.webhookTests = db.webhookTests.slice(-50);
  if (db.twilioCalls.length > 100) db.twilioCalls = db.twilioCalls.slice(-100);
  if (db.subscriptions.length > 300) db.subscriptions = db.subscriptions.slice(-300);
}
