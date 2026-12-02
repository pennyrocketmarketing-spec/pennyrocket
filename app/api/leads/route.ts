import { fail, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { getSessionUser, isLocked } from "@/lib/session";
import { withDb } from "@/lib/store";
import type { Lead, PlanId } from "@/lib/types";
import { clientIp, isEmail, nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TYPES = new Set(["callback", "trial", "demo-booking", "message"]);
const PLANS = new Set(["lite", "plus", "unlimited"]);

export async function GET() {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to view leads.", 401);
  const leads = await withDb((db) => {
    const all = db.leads.slice().reverse();
    if (!user || user.role === "owner") return all;
    return all.filter((lead) => lead.email?.toLowerCase() === user.email || db.receptionists.some((item) => item.id === lead.receptionistId && item.userId === user.id));
  });
  return Response.json({ leads });
}

export async function POST(req: Request) {
  const limit = rateLimit(`leads:${clientIp(req)}`, 8, 10 * 60 * 1000);
  if (!limit.ok) return fail("Too many requests from this network. Try again in a few minutes.", 429);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  if (typeof body.companyWebsite === "string" && body.companyWebsite.trim()) {
    return Response.json({ ok: true, id: "ignored" });
  }
  const name = String(body.name || "").trim().slice(0, 80);
  const email = String(body.email || "").trim().slice(0, 120);
  const phone = String(body.phone || "").trim().slice(0, 40);
  if (name.length < 2) return fail("Add your name.");
  if (!isEmail(email) && phone.length < 8) return fail("Add an email address or a phone number.");
  if (email && !isEmail(email)) return fail("That email address does not look right.");
  const type = TYPES.has(String(body.type)) ? (String(body.type) as Lead["type"]) : "callback";
  const plan = PLANS.has(String(body.plan)) ? (String(body.plan) as PlanId) : undefined;
  const lead = await withDb((db) => {
    const record: Lead = {
      id: uid("lead"),
      type,
      status: "new",
      name,
      company: String(body.company || "").trim().slice(0, 80) || undefined,
      email: email || undefined,
      phone: phone || undefined,
      preferredTime: String(body.preferredTime || "").trim().slice(0, 80) || undefined,
      plan,
      message: String(body.message || "").trim().slice(0, 600) || undefined,
      source: String(body.source || "Website").trim().slice(0, 60) || "Website",
      createdAt: nowIso(),
    };
    db.leads.push(record);
    return record;
  }, true);
  return Response.json({ ok: true, id: lead.id });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to update leads.", 401);
  if (user && user.role !== "owner") return fail("Only the workspace owner can update sales leads.", 403);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const id = String(body.id || "");
  const status = String(body.status || "");
  if (!["new", "contacted", "closed"].includes(status)) return fail("Choose a valid status.");
  const updated = await withDb((db) => {
    const lead = db.leads.find((item) => item.id === id);
    if (!lead) return null;
    lead.status = status as Lead["status"];
    return lead;
  }, true);
  if (!updated) return fail("Lead not found.", 404);
  return Response.json({ lead: updated });
}
