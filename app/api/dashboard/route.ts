import { fail } from "@/lib/http";
import { getPlan } from "@/lib/plans";
import { getSessionUser, isLocked } from "@/lib/session";
import { HALE_ID } from "@/lib/seed";
import { probeStore, withDb } from "@/lib/store";
import type { Receptionist, User } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function allowed(user: User | null, receptionist: Receptionist) {
  if (!user || user.role === "owner") return true;
  return receptionist.userId === user.id;
}

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to open the dashboard.", 401);
  const requested = new URL(req.url).searchParams.get("receptionistId");
  const payload = await withDb((db) => {
    const visible = db.receptionists.filter((item) => allowed(user, item));
    const active =
      visible.find((item) => item.id === requested) ||
      visible.find((item) => item.id === user?.activeReceptionistId) ||
      visible.find((item) => item.id === HALE_ID) ||
      visible.find((item) => item.kind === "business") ||
      visible[0] ||
      null;
    const ownerView = !user || user.role === "owner";
    const calls = db.calls
      .filter((call) => (ownerView ? true : call.receptionistId === active?.id))
      .slice()
      .reverse();
    const leads = db.leads
      .filter((lead) => {
        if (ownerView) return true;
        return lead.email?.toLowerCase() === user?.email || lead.receptionistId === active?.id;
      })
      .slice()
      .reverse();
    const appointments = db.appointments
      .filter((item) => (ownerView ? true : item.receptionistId === active?.id))
      .slice()
      .reverse();
    const month = new Date().toISOString().slice(0, 7);
    const monthCalls = active ? db.calls.filter((call) => call.receptionistId === active.id && call.startedAt.startsWith(month)) : [];
    const durations = calls.map((call) => call.durationSec).filter((value) => value > 0);
    const avg = durations.length ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length) : 0;
    const plan = getPlan(active?.plan);
    return {
      user: user ? { id: user.id, name: user.name, email: user.email, role: user.role } : null,
      receptionists: visible.map((item) => ({
        id: item.id,
        businessName: item.businessName,
        plan: item.plan,
        kind: item.kind,
        sample: item.sample,
      })),
      active,
      calls,
      leads,
      appointments,
      webhookTests: db.webhookTests.filter((item) => (active ? item.receptionistId === active.id : false)).slice(-8).reverse(),
      billingEvents: ownerView ? db.billingEvents.slice(-8).reverse() : [],
      subscriptions: ownerView ? db.subscriptions.slice().reverse() : [],
      stats: {
        totalCalls: calls.length,
        leadsCaptured: calls.filter((call) => call.callerName || call.callerPhone || call.callerEmail).length,
        appointmentsBooked: appointments.filter((item) => item.status !== "cancelled").length,
        avgDuration: avg,
        monthCalls: monthCalls.length,
        callLimit: plan.callLimit,
        planName: plan.name,
      },
    };
  });
  const system = await probeStore();
  const body = {
    ...payload,
    needsSetup: !payload.active,
    system: {
      store: system.mode,
      llm: system.llm,
      tts: system.tts,
      twilio: system.twilio,
      stripe: system.stripe,
      locked: system.locked,
      supabaseConfigured: system.supabaseConfigured,
      supabaseConnected: system.supabaseConnected,
      stripeBilling: system.stripeBilling,
    },
  };
  if (!payload.active && user?.role === "customer") body.needsSetup = true;
  return Response.json(body);
}
