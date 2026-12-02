import { createSeed } from "./seed";
import { getSupabase, safeSupabaseReason } from "./supabase";
import {
  appointmentToRow,
  billingToRow,
  calendarProviderFor,
  callToRow,
  dbFromRows,
  leadToRow,
  receptionistToRow,
  sessionToRow,
  twilioToRow,
  userToRow,
  webhookToRow,
} from "./supabase-map";
import type { DB } from "./types";

type Row = Record<string, unknown>;

async function readTable(table: string) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.from(table).select("*").limit(1000);
  if (error) throw new Error(safeSupabaseReason(error.message));
  return (data || []) as Row[];
}

async function syncDeletes(table: string, key: string, rows: Row[]) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.from(table).select("*").limit(1000);
  if (error) throw new Error(`${table}: ${safeSupabaseReason(error.message)}`);
  const keep = new Set(rows.map((row) => String(row[key])));
  const remove = ((data || []) as unknown as Row[]).map((row) => String(row[key])).filter((id) => id && !keep.has(id));
  for (let index = 0; index < remove.length; index += 100) {
    const chunk = remove.slice(index, index + 100);
    const deleted = await supabase.from(table).delete().in(key, chunk);
    if (deleted.error) throw new Error(`${table}: ${safeSupabaseReason(deleted.error.message)}`);
  }
}

function appointmentRows(db: DB) {
  return db.appointments.map((appointment) => {
    const call = db.calls.find((item) => item.conversationId && item.conversationId === appointment.conversationId);
    const receptionist = db.receptionists.find((item) => item.id === appointment.receptionistId);
    return appointmentToRow(appointment, {
      callId: call?.id || null,
      calendarProvider: calendarProviderFor(receptionist),
    });
  });
}

export async function saveSupabaseDb(db: DB) {
  const supabase = getSupabase();
  if (!supabase) throw new Error("Supabase is not configured.");
  const tables: Array<{ table: string; key: string; rows: Row[] }> = [
    { table: "users", key: "id", rows: db.users.map(userToRow) },
    { table: "receptionists", key: "id", rows: db.receptionists.map(receptionistToRow) },
    { table: "sessions", key: "token", rows: db.sessions.map(sessionToRow) },
    { table: "calls", key: "id", rows: db.calls.map(callToRow) },
    { table: "leads", key: "id", rows: db.leads.map(leadToRow) },
    { table: "appointments", key: "id", rows: appointmentRows(db) },
    { table: "webhook_tests", key: "id", rows: db.webhookTests.map(webhookToRow) },
    { table: "billing_events", key: "id", rows: db.billingEvents.map(billingToRow) },
    { table: "twilio_calls", key: "call_sid", rows: db.twilioCalls.map(twilioToRow) },
  ];
  for (const table of tables) {
    if (!table.rows.length) continue;
    const { error } = await supabase.from(table.table).upsert(table.rows);
    if (error) throw new Error(`${table.table}: ${safeSupabaseReason(error.message)}`);
  }
  for (const table of [...tables].reverse()) {
    await syncDeletes(table.table, table.key, table.rows);
  }
}

export async function loadSupabaseDb(): Promise<DB> {
  const receptionists = await readTable("receptionists");
  if (receptionists.length === 0) {
    const seeded = createSeed();
    await saveSupabaseDb(seeded);
    return seeded;
  }
  const [users, sessions, calls, leads, appointments, webhookTests, billingEvents, twilioCalls] = await Promise.all([
    readTable("users"),
    readTable("sessions"),
    readTable("calls"),
    readTable("leads"),
    readTable("appointments"),
    readTable("webhook_tests"),
    readTable("billing_events"),
    readTable("twilio_calls"),
  ]);
  return dbFromRows({ users, receptionists, sessions, calls, leads, appointments, webhookTests, billingEvents, twilioCalls });
}
