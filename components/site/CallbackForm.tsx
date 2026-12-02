"use client";

import { useState } from "react";
import { Check } from "lucide-react";

const times = ["Tomorrow morning", "Tomorrow afternoon", "This week", "Next week", "I'll take the first slot you have"];

export function CallbackForm({ source = "Book a callback", compact = false }: { source?: string; compact?: boolean }) {
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setStatus("saving");
    setError("");
    const response = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "callback",
        source,
        name: form.get("name"),
        company: form.get("company"),
        email: form.get("email"),
        phone: form.get("phone"),
        preferredTime: form.get("preferredTime"),
        plan: form.get("plan"),
        message: form.get("message"),
        companyWebsite: form.get("companyWebsite"),
      }),
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) {
      setStatus("error");
      setError(data.error || "Could not save that request.");
      return;
    }
    setStatus("done");
  }

  if (status === "done") {
    return (
      <div className="rounded-3xl bg-[#F3FBF6] p-6 text-[#0E6B3C]">
        <div className="flex items-center gap-2 font-bold">
          <Check size={18} /> Callback requested
        </div>
        <p className="mt-2 text-sm text-[#14663A]">
          You&apos;re on the list. The PennyRocket team will use the details you gave to arrange the call. You can also try the live receptionist right now.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3">
      <label className="sr-only" htmlFor="companyWebsite">
        Company website
      </label>
      <input id="companyWebsite" name="companyWebsite" tabIndex={-1} autoComplete="off" className="hidden" />
      <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
        <input className="field" name="name" required placeholder="Your name" aria-label="Your name" />
        <input className="field" name="company" placeholder="Company" aria-label="Company" />
        <input className="field" name="email" type="email" required placeholder="Email" aria-label="Email" />
        <input className="field" name="phone" required placeholder="Phone" aria-label="Phone" />
      </div>
      <div className={compact ? "grid gap-3" : "grid gap-3 sm:grid-cols-2"}>
        <select className="field" name="preferredTime" aria-label="Preferred time" defaultValue="Tomorrow morning">
          {times.map((time) => (
            <option key={time}>{time}</option>
          ))}
        </select>
        <select className="field" name="plan" aria-label="Plan interest" defaultValue="plus">
          <option value="lite">Interested in Lite</option>
          <option value="plus">Interested in Plus</option>
          <option value="unlimited">Interested in Unlimited</option>
        </select>
      </div>
      <textarea className="field min-h-24" name="message" placeholder="What should we cover on the call?" aria-label="Message" />
      {error ? <p className="text-sm font-medium text-[#B42318]">{error}</p> : null}
      <button className="btn-primary" type="submit" disabled={status === "saving"}>
        {status === "saving" ? "Saving…" : "Book a callback"}
      </button>
    </form>
  );
}

export function CallbackButton({ label = "Book a callback" }: { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn-primary" onClick={() => setOpen(true)}>
        {label}
      </button>
      {open ? (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-[#00164D]/50 p-4" role="dialog" aria-modal="true" aria-labelledby="callback-title">
          <div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-[28px] bg-white p-6 shadow-card">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">PENNYROCKET</p>
                <h2 id="callback-title" className="mt-1 text-2xl font-extrabold tracking-tight text-navy">
                  Book a callback
                </h2>
                <p className="mt-1 text-sm text-mute">A person from the team will ring you. No scripts and no hard sell.</p>
              </div>
              <button type="button" className="rounded-full px-3 py-1 text-sm font-semibold text-mute hover:bg-pale" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <div className="mt-5">
              <CallbackForm />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
