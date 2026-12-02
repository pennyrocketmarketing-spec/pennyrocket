import { fail, readJson } from "@/lib/http";
import { getSessionUser, isLocked } from "@/lib/session";
import { withDb } from "@/lib/store";
import type { Appointment } from "@/lib/types";
import { nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to add an appointment.", 401);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const receptionistId = String(body.receptionistId || "");
  const callerName = String(body.callerName || "").trim().slice(0, 80);
  const slot = String(body.slot || "").trim().slice(0, 80);
  if (!receptionistId || callerName.length < 2 || slot.length < 2) {
    return fail("Add the caller name, a time, and which receptionist the booking belongs to.");
  }
  const appointment = await withDb((db) => {
    const receptionist = db.receptionists.find((item) => item.id === receptionistId);
    if (!receptionist) return null;
    if (user && user.role !== "owner" && receptionist.userId !== user.id) return "forbidden" as const;
    const record: Appointment = {
      id: uid("apt"),
      receptionistId,
      callerName,
      company: String(body.company || "").trim().slice(0, 80) || undefined,
      email: String(body.email || "").trim().slice(0, 120) || undefined,
      phone: String(body.phone || "").trim().slice(0, 40) || undefined,
      slot,
      service: String(body.service || "").trim().slice(0, 120) || undefined,
      status: "confirmed",
      source: "Dashboard",
      createdAt: nowIso(),
    };
    db.appointments.push(record);
    return record;
  }, true);
  if (appointment === "forbidden") return fail("You can only book into your own calendar.", 403);
  if (!appointment) return fail("Receptionist not found.", 404);
  return Response.json({ appointment });
}

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to update appointments.", 401);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const status = String(body.status || "");
  if (!["confirmed", "pending", "cancelled"].includes(status)) return fail("Choose a valid status.");
  const updated = await withDb((db) => {
    const appointment = db.appointments.find((item) => item.id === String(body.id || ""));
    if (!appointment) return null;
    const receptionist = db.receptionists.find((item) => item.id === appointment.receptionistId);
    if (user && user.role !== "owner" && receptionist?.userId !== user.id) return "forbidden" as const;
    appointment.status = status as Appointment["status"];
    return appointment;
  }, true);
  if (updated === "forbidden") return fail("You can only update your own appointments.", 403);
  if (!updated) return fail("Appointment not found.", 404);
  return Response.json({ appointment: updated });
}
