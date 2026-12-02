import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

export function supabaseConfig() {
  const url = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  return {
    url,
    configured: Boolean(url && serviceRoleKey),
  };
}

export function getSupabase() {
  const { url, configured } = supabaseConfig();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
  if (!configured) return null;
  if (!client) {
    client = createClient(url, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

export function safeSupabaseReason(message: string) {
  return message.replace(/https?:\/\/\S+/g, "[url]").replace(/eyJ[\w.-]+/g, "[secret]").slice(0, 180);
}

export async function pingSupabase() {
  const supabase = getSupabase();
  if (!supabase) return { connected: false, reason: null as string | null };
  try {
    const { error } = await supabase.from("receptionists").select("id").limit(1);
    if (!error) return { connected: true, reason: null };
    const missing =
      error.code === "42P01" ||
      /does not exist/i.test(error.message) ||
      /schema cache/i.test(error.message);
    if (missing) {
      return {
        connected: false,
        reason: "Supabase answered, but the PennyRocket tables are missing. Run supabase/schema.sql in the SQL editor.",
      };
    }
    return { connected: false, reason: safeSupabaseReason(error.message) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not reach Supabase.";
    return { connected: false, reason: safeSupabaseReason(message) };
  }
}
