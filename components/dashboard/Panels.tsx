"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CallExperience } from "@/components/demo/CallExperience";
import { formatDuration, formatWhen } from "@/lib/format";
import type { Receptionist } from "@/lib/types";
import { VOICES } from "@/lib/voices";
import { useWorkspace } from "./workspace";

function Banner() {
  const [pin, setPin] = useState("");
  const [billing, setBilling] = useState("");
  const [welcome, setWelcome] = useState(false);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const found = hash.get("pin");
    if (found) {
      setPin(found);
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    const search = new URLSearchParams(window.location.search);
    setBilling(search.get("billing") || "");
    setWelcome(search.get("welcome") === "1");
  }, []);
  if (!pin && !billing && !welcome) return null;
  return (
    <div className="mb-4 rounded-3xl bg-[#E7F8EF] px-4 py-3 text-sm text-[#0E6B3C]">
      {welcome ? <p className="font-bold">Your receptionist is live. Place a test call before you forward the phone.</p> : null}
      {pin ? <p>Your sign-in PIN is <strong>{pin}</strong>. Save it with your email. It is only shown once.</p> : null}
      {billing === "trial" ? <p>The free month is recorded on this workspace. Add Stripe keys when you want to take payment.</p> : null}
      {billing === "success" ? <p>Stripe sent the customer back. The subscription is confirmed when the webhook arrives.</p> : null}
      {billing === "cancel" ? <p>Checkout was cancelled. The trial is unchanged.</p> : null}
    </div>
  );
}

export function Overview() {
  const { data, error, loading } = useWorkspace();
  const [open, setOpen] = useState(false);
  if (loading) return <p className="text-mute">Loading the workspace…</p>;
  if (error) return <p className="text-[#B42318]">{error}</p>;
  if (!data?.active) {
    return (
      <div className="rounded-[28px] bg-white p-8">
        <h1 className="text-3xl font-extrabold text-navy">No receptionist yet</h1>
        <Link href="/setup" className="btn-primary mt-4">Start setup</Link>
      </div>
    );
  }
  const limit = data.stats.callLimit;
  const used = data.stats.monthCalls;
  const width = limit ? Math.min(100, Math.round((used / limit) * 100)) : 12;
  return (
    <div>
      <Banner />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-mute">{data.user ? data.user.name : "Sample workspace"} · {data.active.sample ? "Sample data is included so you can look around." : data.active.businessName}</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy">{data.active.businessName}</h1>
        </div>
        <button type="button" className="btn-primary" onClick={() => setOpen(true)}>Test my receptionist</button>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Calls", data.stats.totalCalls],
          ["Leads captured", data.stats.leadsCaptured],
          ["Appointments", data.stats.appointmentsBooked],
          ["Avg duration", formatDuration(data.stats.avgDuration)],
        ].map(([label, value]) => (
          <article key={String(label)} className="rounded-[24px] bg-white p-5 ring-1 ring-[#E7EEF9]">
            <p className="text-xs font-bold uppercase tracking-wide text-mute">{label}</p>
            <p className="mt-2 text-3xl font-extrabold text-navy">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-4 rounded-[24px] bg-white p-5 ring-1 ring-[#E7EEF9]">
        <div className="flex justify-between text-sm font-semibold">
          <span>{data.stats.planName} allowance this month</span>
          <span>{limit ? `${used} / ${limit} calls` : `${used} calls · unlimited`}</span>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#EAF2FF]">
          <div className="h-full bg-[#1450E0]" style={{ width: `${limit ? width : 100}%` }} />
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-xs text-mute">
          <span>Store: {data.system.store}</span>
          <span>OpenAI: {data.system.llm ? "on" : "browser engine"}</span>
          <span>ElevenLabs: {data.system.tts ? "on" : "browser voice"}</span>
          <span>Twilio: {data.system.twilio ? "on" : "not connected"}</span>
          <span>Stripe links: {data.system.stripeBilling.paymentLinksConfigured ? "on" : "not set"}</span>
          <span>Stripe webhook: {data.system.stripeBilling.webhookConfigured ? "on" : "not set"}</span>
          <span>Supabase: {data.system.supabaseConfigured ? (data.system.supabaseConnected ? "connected" : "configured, not reachable") : "not configured"}</span>
        </div>
        {(!data.user || data.user.role === "owner") && data.subscriptions.length ? (
          <div className="mt-4 overflow-x-auto">
            <p className="text-sm font-bold">Subscriptions</p>
            <table className="mt-2 w-full text-left text-sm">
              <thead className="text-xs uppercase text-mute">
                <tr><th className="py-2">Email</th><th>Plan</th><th>Status</th><th>Renews</th></tr>
              </thead>
              <tbody>
                {data.subscriptions.map((subscription) => (
                  <tr key={subscription.id} className="border-t border-[#E7EEF9]">
                    <td className="py-2">{subscription.email || "Unknown"}</td>
                    <td className="capitalize">{subscription.plan || "—"}</td>
                    <td className="capitalize">{subscription.status}</td>
                    <td>{subscription.currentPeriodEnd ? formatWhen(subscription.currentPeriodEnd) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        <p className="mt-2 text-xs text-mute">
          {data.system.supabaseConfigured
            ? "Calls, leads, and receptionist settings are stored in Supabase Postgres."
            : "Supabase is not configured, so this workspace is using the local JSON store."}
        </p>
      </div>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#00164D]/40">
          <div className="h-full w-full max-w-3xl overflow-auto bg-[#F4F7FF] p-4">
            <button type="button" className="mb-3 text-sm font-bold" onClick={() => setOpen(false)}>Close</button>
            <CallExperience layout="studio" source="dashboard-test" receptionistId={data.active.id} anchor={false} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CallsPanel() {
  const { data, error, loading } = useWorkspace();
  const [query, setQuery] = useState("");
  const [source, setSource] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  const calls = useMemo(() => {
    return (data?.calls || []).filter((call) => {
      const haystack = `${call.callerName || ""} ${call.callerCompany || ""} ${call.intent} ${call.summary}`.toLowerCase();
      if (query && !haystack.includes(query.toLowerCase())) return false;
      if (source !== "all" && call.source !== source) return false;
      return true;
    });
  }, [data, query, source]);
  if (loading) return <p>Loading calls…</p>;
  if (error) return <p className="text-[#B42318]">{error}</p>;
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy">Call logs</h1>
      <div className="mt-4 flex flex-wrap gap-2">
        <input className="field max-w-sm" placeholder="Search calls" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search calls" />
        <select className="field max-w-xs" value={source} onChange={(event) => setSource(event.target.value)} aria-label="Filter by source">
          <option value="all">All sources</option>
          <option value="marketing-demo">Live demo</option>
          <option value="dashboard-test">Test calls</option>
          <option value="widget">Website button</option>
          <option value="twilio">Phone</option>
        </select>
      </div>
      <div className="mt-4 space-y-3">
        {calls.length === 0 ? <p className="text-sm text-mute">No calls match. Make a test call from the overview and it will show up here.</p> : null}
        {calls.map((call) => (
          <article key={call.id} className="rounded-[24px] bg-white p-4 ring-1 ring-[#E7EEF9]">
            <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 text-left" onClick={() => setOpen(open === call.id ? null : call.id)}>
              <span>
                <strong>{call.callerName || "Unknown caller"}</strong>
                <span className="ml-2 text-sm text-mute">{call.intent} · {call.source}</span>
              </span>
              <span className="text-sm text-mute">{formatWhen(call.startedAt)} · {formatDuration(call.durationSec)} · {call.sentiment}</span>
            </button>
            {open === call.id ? (
              <div className="mt-3 text-sm leading-6">
                <p>{call.summary}</p>
                <p className="mt-2 text-mute">{[call.callerCompany, call.callerPhone, call.callerEmail, call.bookedSlot].filter(Boolean).join(" · ") || "No extra caller fields."}</p>
                <div className="mt-3 space-y-1">
                  {call.transcript.map((turn, index) => (
                    <p key={index}><strong>{turn.role === "assistant" ? "Receptionist" : "Caller"}:</strong> {turn.content}</p>
                  ))}
                </div>
                <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-2xl bg-mist p-3 text-xs">{call.emailPreview}</pre>
                <button type="button" className="btn-secondary mt-3" onClick={() => {
                  const blob = new Blob([call.emailPreview], { type: "text/plain" });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement("a");
                  anchor.href = url;
                  anchor.download = `${call.id}.txt`;
                  anchor.click();
                  URL.revokeObjectURL(url);
                }}>Download transcript</button>
              </div>
            ) : null}
          </article>
        ))}
      </div>
    </div>
  );
}

export function AppointmentsPanel() {
  const { data, error, loading, reload } = useWorkspace();
  const [note, setNote] = useState("");
  if (loading || !data) return <p>Loading appointments…</p>;
  if (error) return <p className="text-[#B42318]">{error}</p>;
  const active = data.active;
  async function save(next: Receptionist) {
    const response = await fetch("/api/receptionist", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(next),
    });
    const json = (await response.json()) as { error?: string };
    setNote(response.ok ? "Saved." : json.error || "Could not save.");
    if (response.ok) await reload();
  }
  return (
    <div>
      <h1 className="text-3xl font-extrabold text-navy">Appointments</h1>
      {active ? (
        <div className="mt-4 rounded-[24px] bg-white p-4 ring-1 ring-[#E7EEF9]">
          <p className="text-sm font-bold">Calendar connections</p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {(["google", "outlook", "calcom", "calendly"] as const).map((key) => (
              <label key={key} className="inline-flex items-center gap-2 rounded-full bg-mist px-3 py-1">
                <input
                  type="checkbox"
                  checked={active.calendars[key]}
                  disabled={active.plan === "lite"}
                  onChange={(event) => void save({ ...active, calendars: { ...active.calendars, [key]: event.target.checked } })}
                />
                {key === "calcom" ? "Cal.com" : key[0].toUpperCase() + key.slice(1)}
              </label>
            ))}
          </div>
          {active.plan === "lite" ? <p className="mt-2 text-xs text-mute">Diary booking is included on Plus and Unlimited. Lite stores callback requests.</p> : null}
          <p className="mt-4 text-sm font-bold">Hours the receptionist may offer</p>
          <div className="mt-2 grid gap-2">
            {active.hours.map((hour, index) => (
              <div key={hour.day} className="grid grid-cols-[6rem_auto_1fr_1fr] items-center gap-2 text-sm">
                <span>{hour.day}</span>
                <input type="checkbox" checked={!hour.closed} aria-label={`${hour.day} open`} onChange={(event) => {
                  const hours = active.hours.map((item, itemIndex) => itemIndex === index ? { ...item, closed: !event.target.checked } : item);
                  void save({ ...active, hours });
                }} />
                <input className="field" type="time" value={hour.open} aria-label={`${hour.day} opens`} onChange={(event) => {
                  const hours = active.hours.map((item, itemIndex) => itemIndex === index ? { ...item, open: event.target.value } : item);
                  void save({ ...active, hours });
                }} />
                <input className="field" type="time" value={hour.close} aria-label={`${hour.day} closes`} onChange={(event) => {
                  const hours = active.hours.map((item, itemIndex) => itemIndex === index ? { ...item, close: event.target.value } : item);
                  void save({ ...active, hours });
                }} />
              </div>
            ))}
          </div>
          {note ? <p className="mt-2 text-sm text-mute">{note}</p> : null}
        </div>
      ) : null}
      <form
        className="mt-4 grid gap-2 rounded-[24px] bg-white p-4 ring-1 ring-[#E7EEF9] sm:grid-cols-2"
        onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const response = await fetch("/api/appointments", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              receptionistId: active?.id,
              callerName: form.get("callerName"),
              company: form.get("company"),
              phone: form.get("phone"),
              email: form.get("email"),
              slot: form.get("slot"),
              service: form.get("service"),
            }),
          });
          if (response.ok) {
            event.currentTarget.reset();
            await reload();
          }
        }}
      >
        <input className="field" name="callerName" required placeholder="Caller name" aria-label="Caller name" />
        <input className="field" name="company" placeholder="Company" aria-label="Company" />
        <input className="field" name="phone" placeholder="Phone" aria-label="Phone" />
        <input className="field" name="email" placeholder="Email" aria-label="Email" />
        <input className="field" name="slot" required placeholder="Thursday at 10:00" aria-label="Time" />
        <input className="field" name="service" placeholder="Service" aria-label="Service" />
        <button className="btn-primary sm:col-span-2" type="submit">Add appointment</button>
      </form>
      <div className="mt-4 overflow-x-auto rounded-[24px] bg-white ring-1 ring-[#E7EEF9]">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase text-mute">
            <tr><th className="p-3">Caller</th><th>When</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {data.appointments.map((item) => (
              <tr key={item.id} className="border-t border-[#E7EEF9]">
                <td className="p-3"><strong>{item.callerName}</strong><div className="text-mute">{item.company}</div></td>
                <td>{item.slot}</td>
                <td className="capitalize">{item.status}</td>
                <td>
                  {item.status !== "cancelled" ? (
                    <button type="button" className="text-xs font-bold text-[#B42318]" onClick={async () => {
                      await fetch("/api/appointments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: item.id, status: "cancelled" }) });
                      await reload();
                    }}>Cancel</button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettingsPanel() {
  const { data, loading, error, reload } = useWorkspace();
  const [draft, setDraft] = useState<Receptionist | null>(null);
  const [note, setNote] = useState("");
  useEffect(() => { if (data?.active) setDraft(data.active); }, [data]);
  if (loading) return <p>Loading settings…</p>;
  if (error) return <p className="text-[#B42318]">{error}</p>;
  if (!draft || !data?.active) return <p>Finish setup to edit a receptionist. <Link href="/setup" className="font-bold text-[#1450E0]">Start setup</Link></p>;
  return (
    <form
      className="grid max-w-3xl gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        const response = await fetch("/api/receptionist", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        });
        const json = (await response.json()) as { error?: string };
        setNote(response.ok ? "Receptionist updated." : json.error || "Could not save.");
        if (response.ok) await reload();
      }}
    >
      <h1 className="text-3xl font-extrabold text-navy">Receptionist</h1>
      <p className="text-sm text-mute">PennyRocket number {draft.pennyrocketNumber}. Forward your existing line {draft.existingPhone || "(add it below)"} to that number.</p>
      <input className="field" value={draft.greeting} aria-label="Greeting" onChange={(event) => setDraft({ ...draft, greeting: event.target.value })} />
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="field" value={draft.receptionistName} aria-label="Receptionist name" onChange={(event) => setDraft({ ...draft, receptionistName: event.target.value })} />
        <select className="field" value={draft.voiceId} aria-label="Voice" onChange={(event) => setDraft({ ...draft, voiceId: event.target.value as Receptionist["voiceId"] })}>
          {VOICES.map((voice) => <option key={voice.id} value={voice.id}>{voice.name}</option>)}
        </select>
      </div>
      <select className="field" value={draft.tone} aria-label="Tone" onChange={(event) => setDraft({ ...draft, tone: event.target.value })}>
        {["Professional", "Warm", "Calm", "Upbeat", "Formal"].map((tone) => <option key={tone}>{tone}</option>)}
      </select>
      <textarea className="field min-h-24" value={draft.instructions} aria-label="Instructions" onChange={(event) => setDraft({ ...draft, instructions: event.target.value })} />
      <textarea className="field min-h-24" value={draft.policies} aria-label="Policies" onChange={(event) => setDraft({ ...draft, policies: event.target.value })} />
      <textarea className="field min-h-28" aria-label="FAQs" value={draft.faqs.map((faq) => `${faq.question}\n${faq.answer}`).join("\n\n")} onChange={(event) => {
        const faqs = event.target.value.split(/\n\s*\n/).map((block, index) => {
          const [question, ...rest] = block.split("\n");
          return { id: draft.faqs[index]?.id || `faq_${index}`, question: question || "", answer: rest.join(" ") };
        }).filter((faq) => faq.question || faq.answer);
        setDraft({ ...draft, faqs });
      }} />
      <input className="field" aria-label="Existing phone" value={draft.existingPhone} onChange={(event) => setDraft({ ...draft, existingPhone: event.target.value })} />
      <input className="field" aria-label="Summary email" value={draft.summaryEmail} onChange={(event) => setDraft({ ...draft, summaryEmail: event.target.value })} />
      <button className="btn-primary w-fit" type="submit">Save receptionist</button>
      {note ? <p className="text-sm text-mute">{note}</p> : null}
    </form>
  );
}

export function WidgetPanel() {
  const { data, loading, error, reload } = useWorkspace();
  const [url, setUrl] = useState("");
  const [result, setResult] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => { if (data?.active) setUrl(data.active.webhookUrl); }, [data]);
  useEffect(() => { setOrigin(window.location.origin); }, []);
  if (loading || !data?.active) return <p>Loading widget…</p>;
  if (error) return <p className="text-[#B42318]">{error}</p>;
  const snippet = `<script src="${origin}/widget.js" data-receptionist="${data.active.id}" async></script>`;
  const unlimited = data.active.plan === "unlimited" || data.active.kind === "product";
  return (
    <div className="grid gap-4">
      <h1 className="text-3xl font-extrabold text-navy">Website call button and API</h1>
      {!unlimited ? <p className="rounded-2xl bg-[#FFF7E8] px-4 py-3 text-sm">The embed button and webhooks are part of Unlimited. You can still preview the button here.</p> : null}
      <div className="overflow-hidden rounded-[28px] bg-white ring-1 ring-[#E7EEF9]">
        <iframe title="Call button preview" src={`/embed?id=${data.active.id}`} className="h-[640px] w-full" />
      </div>
      <label className="text-sm font-semibold">Embed snippet
        <textarea className="field mt-1 min-h-24 font-mono text-xs" readOnly value={snippet} />
      </label>
      <button type="button" className="btn-secondary w-fit" onClick={() => void navigator.clipboard.writeText(snippet)}>Copy snippet</button>
      <label className="text-sm font-semibold">Webhook URL
        <input className="field mt-1" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com/hooks/pennyrocket" />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary" onClick={async () => {
          await fetch("/api/receptionist", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...data.active, webhookUrl: url }) });
          setResult("Webhook URL saved.");
          await reload();
        }}>Save webhook</button>
        <button type="button" className="btn-primary" onClick={async () => {
          const response = await fetch("/api/webhook/test", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ receptionistId: data.active?.id, url }),
          });
          const json = (await response.json()) as { error?: string; result?: { ok: boolean; status?: number; responseSnippet: string } };
          setResult(json.error || `${json.result?.ok ? "Delivered" : "Not delivered"} ${json.result?.status || ""} ${json.result?.responseSnippet || ""}`);
          await reload();
        }}>Send test webhook</button>
      </div>
      {result ? <p className="text-sm text-mute">{result}</p> : null}
      <div className="rounded-[24px] bg-white p-4 ring-1 ring-[#E7EEF9]">
        <p className="text-sm font-bold">API key</p>
        <p className="mt-2 break-all font-mono text-sm">{showKey ? data.active.apiKey : data.active.apiKey.slice(0, 12) + "••••••••"}</p>
        <div className="mt-3 flex gap-2">
          <button type="button" className="btn-secondary" onClick={() => setShowKey((value) => !value)}>{showKey ? "Hide" : "Reveal"}</button>
          <button type="button" className="btn-secondary" onClick={() => void navigator.clipboard.writeText(data.active?.apiKey || "")}>Copy</button>
          <button type="button" className="btn-secondary" onClick={async () => {
            await fetch("/api/api-key", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ receptionistId: data.active?.id }) });
            await reload();
          }}>Regenerate</button>
        </div>
      </div>
    </div>
  );
}

export function LeadsPanel() {
  const { data, loading, error, reload } = useWorkspace();
  const [query, setQuery] = useState("");
  if (loading || !data) return <p>Loading leads…</p>;
  if (error) return <p className="text-[#B42318]">{error}</p>;
  const leads = data.leads.filter((lead) => `${lead.name} ${lead.company || ""} ${lead.email || ""} ${lead.type}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-navy">Sales leads</h1>
        <button type="button" className="btn-secondary" onClick={() => {
          const header = "name,company,email,phone,type,status,plan,time,source,message";
          const rows = leads.map((lead) => [lead.name, lead.company, lead.email, lead.phone, lead.type, lead.status, lead.plan, lead.preferredTime, lead.source, lead.message].map((value) => `"${String(value || "").replace(/"/g, '""')}"`).join(","));
          const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement("a");
          anchor.href = url;
          anchor.download = "pennyrocket-leads.csv";
          anchor.click();
          URL.revokeObjectURL(url);
        }}>Export CSV</button>
      </div>
      <input className="field mt-4 max-w-sm" placeholder="Search leads" value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Search leads" />
      <div className="mt-4 space-y-3">
        {leads.map((lead) => (
          <article key={lead.id} className="rounded-[24px] bg-white p-4 ring-1 ring-[#E7EEF9]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <strong>{lead.name}</strong>
                <p className="text-sm text-mute">{lead.company} · {lead.type} · {lead.plan || "no plan"} · {formatWhen(lead.createdAt)}</p>
              </div>
              <select
                className="field max-w-[10rem]"
                value={lead.status}
                aria-label={`Status for ${lead.name}`}
                onChange={async (event) => {
                  await fetch("/api/leads", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: lead.id, status: event.target.value }) });
                  await reload();
                }}
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="closed">Closed</option>
              </select>
            </div>
            <p className="mt-2 text-sm">{lead.message}</p>
            <p className="mt-1 text-xs text-mute">{[lead.email, lead.phone, lead.preferredTime, lead.source].filter(Boolean).join(" · ")}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
