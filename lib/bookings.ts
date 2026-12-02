import type { BookingDraft, PublicProfile } from "./types";
import { withDb } from "./store";
import { nowIso, uid } from "./utils";

export async function persistBooking(input: {
  profile: PublicProfile;
  conversationId: string;
  booking: BookingDraft;
  source: string;
}) {
  const captured = input.booking.captured;
  const callerName = captured.name;
  const slot = captured.slot;
  if (!callerName || !slot || (!captured.email && !captured.phone)) return null;

  return withDb((db) => {
    const existingLead = db.leads.find((lead) => lead.conversationId === input.conversationId);
    const makeLead = input.profile.kind === "product" || input.booking.status === "pending";
    let leadId = existingLead?.id;

    if (makeLead) {
      if (existingLead) {
        existingLead.name = callerName;
        existingLead.company = captured.company;
        existingLead.email = captured.email;
        existingLead.phone = captured.phone;
        existingLead.preferredTime = slot;
        existingLead.message = captured.reason || existingLead.message;
        existingLead.plan = input.profile.kind === "product" ? input.profile.plan : existingLead.plan;
      } else {
        leadId = uid("lead");
        db.leads.push({
          id: leadId,
          type: input.profile.kind === "product" ? "demo-booking" : "callback",
          status: "new",
          name: callerName,
          company: captured.company,
          email: captured.email,
          phone: captured.phone,
          preferredTime: slot,
          plan: input.profile.kind === "product" ? "unlimited" : input.profile.plan,
          message: captured.reason,
          source: input.source,
          conversationId: input.conversationId,
          receptionistId: input.profile.id,
          createdAt: nowIso(),
        });
      }
    }

    const existingAppointment = db.appointments.find((item) => item.conversationId === input.conversationId);
    if (existingAppointment) {
      existingAppointment.callerName = callerName;
      existingAppointment.company = captured.company;
      existingAppointment.email = captured.email;
      existingAppointment.phone = captured.phone;
      existingAppointment.slot = slot;
      existingAppointment.status = input.booking.status === "pending" ? "pending" : "confirmed";
      return existingAppointment;
    }

    const appointment = {
      id: uid("apt"),
      receptionistId: input.profile.id,
      leadId,
      conversationId: input.conversationId,
      callerName,
      company: captured.company,
      email: captured.email,
      phone: captured.phone,
      slot,
      service: captured.reason,
      status: input.booking.status === "pending" ? ("pending" as const) : ("confirmed" as const),
      source: input.source,
      createdAt: nowIso(),
    };
    db.appointments.push(appointment);
    return appointment;
  }, true);
}
