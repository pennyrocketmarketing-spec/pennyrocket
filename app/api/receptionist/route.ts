import { fail, readJson } from "@/lib/http";
import { sanitizeReceptionist } from "@/lib/receptionist-input";
import { issueToken, isLocked, ownerEmail } from "@/lib/session";
import { setSessionCookie } from "@/lib/session";
import { getSessionUser } from "@/lib/session";
import { HALE_ID } from "@/lib/seed";
import { withDb } from "@/lib/store";
import { defaultHours, type Receptionist } from "@/lib/types";
import { apiKey, hashPin, makePin, normalizeEmail, nowIso, pennyrocketNumber, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function blankReceptionist(id: string, userId: string | null): Receptionist {
  const stamp = nowIso();
  return {
    id,
    userId,
    kind: "business",
    sample: false,
    businessName: "",
    websiteUrl: "",
    description: "",
    services: [],
    plan: "plus",
    greeting: "",
    summaryEmail: "",
    receptionistName: "Ava",
    voiceId: "ava",
    tone: "Warm",
    instructions: "",
    pronunciations: [],
    faqs: [],
    policies: "",
    captureFields: ["name", "phone", "email", "reason"],
    existingPhone: "",
    pennyrocketNumber: pennyrocketNumber(id),
    forwardingNotes: "",
    hours: defaultHours(),
    calendars: { google: false, outlook: false, calcom: false, calendly: false },
    webhookUrl: "",
    apiKey: apiKey(),
    timezone: "Europe/London",
    active: true,
    createdAt: stamp,
    updatedAt: stamp,
  };
}

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to view this receptionist.", 401);
  const id = new URL(req.url).searchParams.get("id");
  const receptionist = await withDb((db) => {
    const visible = !user || user.role === "owner"
      ? db.receptionists
      : db.receptionists.filter((item) => item.userId === user.id);
    return visible.find((item) => item.id === id) || visible.find((item) => item.id === user?.activeReceptionistId) || visible.find((item) => item.id === HALE_ID) || visible[0] || null;
  });
  if (!receptionist) return fail("No receptionist yet. Finish setup to create one.", 404);
  return Response.json({ receptionist });
}

export async function PUT(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to edit this receptionist.", 401);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const id = String(body.id || "");
  const saved = await withDb((db) => {
    const current = db.receptionists.find((item) => item.id === id);
    if (!current) return { error: "Receptionist not found.", status: 404 };
    if (user && user.role !== "owner" && current.userId !== user.id) {
      return { error: "You can only edit your own receptionist.", status: 403 };
    }
    const sanitized = sanitizeReceptionist(body, current);
    if (!sanitized.ok) return { error: sanitized.error, status: 400 };
    Object.assign(current, sanitized.value, { id: current.id, userId: current.userId, apiKey: current.apiKey, sample: current.sample, kind: current.kind });
    return { receptionist: current };
  }, true);
  if ("error" in saved && saved.error) return fail(saved.error, saved.status);
  return Response.json(saved);
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const ownerName = String(body.ownerName || body.businessName || "Owner").trim().slice(0, 80);
  const id = uid("rcp");
  const draft = blankReceptionist(id, null);
  const sanitized = sanitizeReceptionist(body, draft);
  if (!sanitized.ok) return fail(sanitized.error);

  const email = normalizeEmail(sanitized.value.summaryEmail);
  const pin = isLocked() ? makePin() : undefined;
  const result = await withDb((db) => {
    let user = db.users.find((item) => item.email === email);
    const shouldOwn = Boolean(ownerEmail() && email === ownerEmail()) || (!ownerEmail() && !isLocked());
    if (!user) {
      user = {
        id: uid("usr"),
        name: ownerName || sanitized.value.businessName,
        email,
        role: shouldOwn ? "owner" : "customer",
        pinHash: pin ? hashPin(pin) : undefined,
        createdAt: nowIso(),
      };
      db.users.push(user);
    } else if (shouldOwn) {
      user.role = "owner";
      user.name = ownerName || user.name;
    }
    const receptionist: Receptionist = {
      ...sanitized.value,
      id,
      userId: user.id,
      sample: false,
      kind: "business",
      apiKey: apiKey(),
      pennyrocketNumber: pennyrocketNumber(id),
    };
    db.receptionists.push(receptionist);
    user.activeReceptionistId = receptionist.id;
    db.leads.push({
      id: uid("lead"),
      type: "trial",
      status: "new",
      name: user.name,
      company: receptionist.businessName,
      email: user.email,
      phone: receptionist.existingPhone || undefined,
      plan: receptionist.plan,
      preferredTime: "Trial started",
      message: `Started the ${receptionist.plan} trial.`,
      source: "Setup wizard",
      receptionistId: receptionist.id,
      createdAt: nowIso(),
    });
    const token = issueToken(db, user.id);
    return { token, receptionistId: receptionist.id, email: user.email, role: user.role };
  }, true);

  await setSessionCookie(result.token);
  return Response.json({
    ok: true,
    receptionistId: result.receptionistId,
    email: result.email,
    role: result.role,
    pin: pin || null,
    redirect: "/dashboard?welcome=1",
  });
}
