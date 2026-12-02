"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, Plus, Trash2 } from "lucide-react";
import { PLANS } from "@/lib/plans";
import { CAPTURE_FIELDS, defaultHours, type FaqItem, type PlanId, type Pronunciation, type VoiceId } from "@/lib/types";
import { VOICES } from "@/lib/voices";
import { cn } from "@/lib/format";
import { playClip, stopSpeaking } from "@/components/demo/speech";
import { planCheckoutHref, stripePaymentLink } from "@/lib/payments";

const STEPS = ["Plan", "Website", "Greeting", "Voice", "Tone", "Knowledge", "Go live"];
const TONES = ["Professional", "Warm", "Calm", "Upbeat", "Formal"];

interface Draft {
  ownerName: string;
  plan: PlanId;
  businessName: string;
  websiteUrl: string;
  description: string;
  services: string[];
  greeting: string;
  summaryEmail: string;
  receptionistName: string;
  voiceId: VoiceId;
  tone: string;
  instructions: string;
  pronunciations: Pronunciation[];
  faqs: FaqItem[];
  policies: string;
  captureFields: string[];
  existingPhone: string;
  hours: ReturnType<typeof defaultHours>;
  greetingTouched: boolean;
}

const initial = (): Draft => ({
  ownerName: "",
  plan: "plus",
  businessName: "",
  websiteUrl: "",
  description: "",
  services: [],
  greeting: "",
  summaryEmail: "",
  receptionistName: "Ava",
  voiceId: "ava",
  tone: "Warm",
  instructions: "",
  pronunciations: [{ word: "", say: "" }],
  faqs: [{ id: "faq_1", question: "", answer: "" }],
  policies: "Don't ask callers for card numbers or passwords. If you are not sure, take a message.",
  captureFields: ["name", "phone", "email", "reason"],
  existingPhone: "",
  hours: defaultHours(),
  greetingTouched: false,
});

function defaultGreeting(business: string, name: string) {
  const firm = business.trim() || "the business";
  return `Hello, you've reached ${firm}. I'm ${name}. I can answer a question, take a message, or book a time. How can I help?`;
}

export function Wizard() {
  const params = useSearchParams();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>(initial);
  const [error, setError] = useState("");
  const [scrapeNote, setScrapeNote] = useState("");
  const [scraping, setScraping] = useState(false);
  const [saving, setSaving] = useState(false);
  const [noSite, setNoSite] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem("pennyrocket-setup-draft");
    const plan = params.get("plan");
    const requested = Number(params.get("step") || "1");
    if (saved) {
      try {
        const parsed = JSON.parse(saved) as Draft;
        setDraft({ ...initial(), ...parsed, plan: (plan as PlanId) || parsed.plan || "plus" });
      } catch {
        if (plan === "lite" || plan === "plus" || plan === "unlimited") setDraft((current) => ({ ...current, plan }));
      }
    } else if (plan === "lite" || plan === "plus" || plan === "unlimited") {
      setDraft((current) => ({ ...current, plan }));
    }
    if (requested >= 1 && requested <= 7) setStep(requested);
  }, [params]);

  useEffect(() => {
    window.localStorage.setItem("pennyrocket-setup-draft", JSON.stringify(draft));
  }, [draft]);

  useEffect(() => {
    if (draft.greetingTouched) return;
    setDraft((current) => ({ ...current, greeting: defaultGreeting(current.businessName, current.receptionistName) }));
  }, [draft.businessName, draft.receptionistName, draft.greetingTouched]);

  function patch(partial: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...partial }));
  }

  function validate(current: number) {
    if (current === 1 && !draft.plan) return "Choose a plan.";
    if (current === 2) {
      if (!noSite && draft.websiteUrl && !/^https?:\/\//i.test(draft.websiteUrl)) return "Include https:// at the start of the website.";
      if (!draft.businessName.trim()) return "Add the business name.";
      if (!draft.description.trim()) return "Add a short description. You can type it if the website could not be read.";
    }
    if (current === 3) {
      if (!draft.ownerName.trim()) return "Add your name.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.summaryEmail)) return "Add the email that should receive call summaries.";
      if (draft.greeting.trim().length < 8) return "Write the greeting callers will hear.";
    }
    if (current === 4 && draft.receptionistName.trim().length < 2) return "Give the receptionist a name.";
    return "";
  }

  const paid = params.get("checkout") === "success";

  function next() {
    const message = validate(step);
    setError(message);
    if (message) return;
    if (step === 1 && !paid && stripePaymentLink(draft.plan)) {
      window.location.href = planCheckoutHref(draft.plan, { email: draft.summaryEmail, reference: draft.plan });
      return;
    }
    setStep((value) => Math.min(7, value + 1));
  }

  async function scrape() {
    setScraping(true);
    setScrapeNote("");
    const response = await fetch("/api/scrape-site", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url: draft.websiteUrl }),
    });
    const data = (await response.json()) as { ok?: boolean; error?: string; title?: string; description?: string; services?: string[] };
    setScraping(false);
    if (!response.ok || !data.ok) {
      setScrapeNote(data.error || "The site could not be read. Add the description yourself.");
      return;
    }
    patch({
      businessName: draft.businessName || data.title || "",
      description: data.description || draft.description,
      services: data.services?.length ? data.services : draft.services,
    });
    setScrapeNote("Drafted from the public page. Edit anything that isn't right.");
  }

  async function activate() {
    const message = [2, 3, 4].map(validate).find(Boolean) || "";
    if (message) {
      setError(message);
      return;
    }
    setSaving(true);
    setError("");
    const response = await fetch("/api/receptionist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...draft,
        faqs: draft.faqs.filter((faq) => faq.question.trim() && faq.answer.trim()),
        pronunciations: draft.pronunciations.filter((item) => item.word.trim() && item.say.trim()),
        services: draft.services.map((item) => item.trim()).filter(Boolean),
      }),
    });
    const data = (await response.json()) as { error?: string; pin?: string | null };
    setSaving(false);
    if (!response.ok) {
      setError(data.error || "Activation didn't complete.");
      return;
    }
    window.localStorage.removeItem("pennyrocket-setup-draft");
    const pin = data.pin ? `#pin=${encodeURIComponent(data.pin)}` : "";
    router.push(`/dashboard?welcome=1${pin}`);
  }

  const compact = draft.existingPhone || "your existing number";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">SETUP</p>
      <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-navy">Set up your receptionist</h1>
      <p className="mt-2 text-sm text-mute">Step {step} of 7 · {STEPS[step - 1]}. Most people finish this in under a minute.</p>
      <ol className="mt-6 flex gap-2 overflow-x-auto">
        {STEPS.map((label, index) => (
          <li key={label}>
            <button
              type="button"
              onClick={() => setStep(index + 1)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold",
                step === index + 1 ? "bg-[#1450E0] text-white" : index + 1 < step ? "bg-[#E7F8EF] text-[#0E6B3C]" : "bg-pale text-[#24315C]",
              )}
            >
              <span>{index + 1 < step ? <Check size={12} /> : index + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {paid ? (
        <div className="mt-6 rounded-3xl bg-[#E7F8EF] px-4 py-3 text-sm text-[#0E6B3C]">
          <p className="font-bold">Payment confirmed — your subscription is active.</p>
          <p className="mt-1">The {draft.plan} plan is selected. Carry on with setup, then activate the receptionist.</p>
        </div>
      ) : null}
      <div className="mt-6 rounded-[28px] bg-white p-6 shadow-card ring-1 ring-[#E7EEF9]">
        {step === 1 ? (
          <div className="grid gap-3">
            {PLANS.map((plan) => (
              <button
                key={plan.id}
                type="button"
                onClick={() => patch({ plan: plan.id })}
                className={cn("rounded-3xl border p-4 text-left", draft.plan === plan.id ? "border-[#1450E0] bg-[#F3F7FF]" : "border-[#E4ECFF]")}
              >
                <span className="flex items-center justify-between">
                  <strong>{plan.name}</strong>
                  <span>£{plan.price}/mo ex VAT</span>
                </span>
                <span className="mt-1 block text-sm text-mute">{plan.calls}. {plan.blurb} First month free.</span>
              </button>
            ))}
          </div>
        ) : null}

        {step === 2 ? (
          <div className="grid gap-3">
            <label className="text-sm font-semibold">Website
              <input className="field mt-1" placeholder="https://yourbusiness.co.uk" value={draft.websiteUrl} onChange={(event) => patch({ websiteUrl: event.target.value })} disabled={noSite} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={noSite} onChange={(event) => setNoSite(event.target.checked)} />
              I&apos;ll describe the business myself
            </label>
            {!noSite ? (
              <button type="button" className="btn-secondary w-fit" onClick={() => void scrape()} disabled={scraping || !draft.websiteUrl}>
                {scraping ? "Reading the site…" : "Read my website"}
              </button>
            ) : null}
            {scrapeNote ? <p className="text-sm text-mute">{scrapeNote}</p> : null}
            <label className="text-sm font-semibold">Business name
              <input className="field mt-1" value={draft.businessName} onChange={(event) => patch({ businessName: event.target.value })} />
            </label>
            <label className="text-sm font-semibold">Description
              <textarea className="field mt-1 min-h-28" value={draft.description} onChange={(event) => patch({ description: event.target.value })} />
            </label>
            <label className="text-sm font-semibold">Services, separated by commas
              <input className="field mt-1" value={draft.services.join(", ")} onChange={(event) => patch({ services: event.target.value.split(",").map((item) => item.trim()) })} />
            </label>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="grid gap-3">
            <label className="text-sm font-semibold">Your name
              <input className="field mt-1" value={draft.ownerName} onChange={(event) => patch({ ownerName: event.target.value })} />
            </label>
            <label className="text-sm font-semibold">Send call summaries to
              <input className="field mt-1" type="email" value={draft.summaryEmail} onChange={(event) => patch({ summaryEmail: event.target.value })} />
            </label>
            <label className="text-sm font-semibold">Opening greeting
              <textarea className="field mt-1 min-h-28" value={draft.greeting} onChange={(event) => patch({ greeting: event.target.value, greetingTouched: true })} />
            </label>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="grid gap-4">
            <label className="text-sm font-semibold">Receptionist name
              <input className="field mt-1" value={draft.receptionistName} onChange={(event) => patch({ receptionistName: event.target.value })} />
            </label>
            <div className="grid gap-2">
              {VOICES.map((voice) => (
                <button key={voice.id} type="button" onClick={() => patch({ voiceId: voice.id })} className={cn("flex items-center justify-between rounded-2xl border px-4 py-3 text-left", draft.voiceId === voice.id ? "border-[#1450E0] bg-[#F3F7FF]" : "border-[#E4ECFF]")}>
                  <span>
                    <strong className="block">{voice.name}</strong>
                    <span className="text-sm text-mute">{voice.description}. {voice.detail}</span>
                  </span>
                  <span
                    className="text-sm font-bold text-[#1450E0]"
                    onClick={(event) => {
                      event.stopPropagation();
                      stopSpeaking();
                      void playClip(`/voices/${voice.id}-preview.mp3`);
                    }}
                  >
                    Preview
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 5 ? (
          <div className="grid gap-3">
            <label className="text-sm font-semibold">Tone
              <select className="field mt-1" value={draft.tone} onChange={(event) => patch({ tone: event.target.value })}>
                {TONES.map((tone) => <option key={tone}>{tone}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold">Instructions for the receptionist
              <textarea className="field mt-1 min-h-28" placeholder="Always offer a free intro call. Never quote a price." value={draft.instructions} onChange={(event) => patch({ instructions: event.target.value })} />
            </label>
            <div>
              <p className="text-sm font-semibold">Pronunciation</p>
              {draft.pronunciations.map((item, index) => (
                <div key={index} className="mt-2 grid grid-cols-[1fr_1fr_auto] gap-2">
                  <input className="field" placeholder="Word" aria-label="Word to pronounce" value={item.word} onChange={(event) => {
                    const pronunciations = [...draft.pronunciations];
                    pronunciations[index] = { ...item, word: event.target.value };
                    patch({ pronunciations });
                  }} />
                  <input className="field" placeholder="Say it as" aria-label="Spoken form" value={item.say} onChange={(event) => {
                    const pronunciations = [...draft.pronunciations];
                    pronunciations[index] = { ...item, say: event.target.value };
                    patch({ pronunciations });
                  }} />
                  <button type="button" className="grid w-11 place-items-center rounded-2xl border border-[#E4ECFF]" aria-label="Remove pronunciation" onClick={() => patch({ pronunciations: draft.pronunciations.filter((_, itemIndex) => itemIndex !== index) })}>
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
              <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#1450E0]" onClick={() => patch({ pronunciations: [...draft.pronunciations, { word: "", say: "" }] })}>
                <Plus size={14} /> Add a word
              </button>
            </div>
          </div>
        ) : null}

        {step === 6 ? (
          <div className="grid gap-4">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">FAQs and policies</p>
                <label className="cursor-pointer text-sm font-bold text-[#1450E0]">
                  Upload .txt
                  <input
                    type="file"
                    accept=".txt,.md,.csv,text/plain"
                    className="hidden"
                    onChange={async (event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      const text = await file.text();
                      const chunks = text.split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
                      const faqs = chunks.map((block, index) => {
                        const [question, ...rest] = block.split("\n");
                        return { id: `faq_up_${index}`, question: question.replace(/^q[:.\-\s]*/i, ""), answer: rest.join(" ").replace(/^a[:.\-\s]*/i, "") || question };
                      }).filter((faq) => faq.question && faq.answer);
                      if (faqs.length) patch({ faqs });
                    }}
                  />
                </label>
              </div>
              {draft.faqs.map((faq, index) => (
                <div key={faq.id} className="mt-2 grid gap-2 rounded-2xl bg-mist p-3">
                  <input className="field" placeholder="Question" aria-label="FAQ question" value={faq.question} onChange={(event) => {
                    const faqs = [...draft.faqs];
                    faqs[index] = { ...faq, question: event.target.value };
                    patch({ faqs });
                  }} />
                  <textarea className="field min-h-20" placeholder="Answer" aria-label="FAQ answer" value={faq.answer} onChange={(event) => {
                    const faqs = [...draft.faqs];
                    faqs[index] = { ...faq, answer: event.target.value };
                    patch({ faqs });
                  }} />
                  <button type="button" className="w-fit text-xs font-bold text-[#B42318]" onClick={() => patch({ faqs: draft.faqs.filter((item) => item.id !== faq.id) })}>Remove</button>
                </div>
              ))}
              <button type="button" className="mt-2 text-sm font-bold text-[#1450E0]" onClick={() => patch({ faqs: [...draft.faqs, { id: `faq_${Date.now()}`, question: "", answer: "" }] })}>Add FAQ</button>
            </div>
            <label className="text-sm font-semibold">Policies
              <textarea className="field mt-1 min-h-24" value={draft.policies} onChange={(event) => patch({ policies: event.target.value })} />
            </label>
            <fieldset>
              <legend className="text-sm font-semibold">Caller details to capture</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {CAPTURE_FIELDS.map((field) => {
                  const on = draft.captureFields.includes(field);
                  return (
                    <label key={field} className={cn("cursor-pointer rounded-full px-3 py-1 text-sm font-semibold", on ? "bg-[#1450E0] text-white" : "bg-pale")}>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={on}
                        onChange={() => patch({ captureFields: on ? draft.captureFields.filter((item) => item !== field) : [...draft.captureFields, field] })}
                      />
                      {field}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          </div>
        ) : null}

        {step === 7 ? (
          <div className="grid gap-4 text-sm">
            <label className="font-semibold">Your existing business number
              <input className="field mt-1" placeholder="0161 496 0128" value={draft.existingPhone} onChange={(event) => patch({ existingPhone: event.target.value })} />
            </label>
            <div className="rounded-3xl bg-[#F3F7FF] p-4">
              <p className="font-bold text-navy">Your PennyRocket number</p>
              <p className="mt-1 text-2xl font-extrabold text-[#1450E0]">Shown in your dashboard</p>
              <p className="mt-2 text-mute">Browser calls work the moment you activate. The divert number is generated with the receptionist so you can forward your existing line. Connect Twilio when you want that number to ring on the public phone network.</p>
              <ol className="mt-3 list-decimal space-y-1 pl-4 text-[#24315C]">
                <li>Keep {draft.existingPhone || "your existing number"}.</li>
                <li>After activation, turn on unconditional divert to the PennyRocket number in the dashboard. The usual UK code is *21* then that number then #. Cancel with #21#.</li>
                <li>Confirm the exact steps with BT, Virgin Media, Sky, Vodafone, or whoever bills the line.</li>
              </ol>
            </div>
            <div>
              <p className="font-semibold">Hours a person is available</p>
              {draft.hours.map((hour, index) => (
                <div key={hour.day} className="mt-2 grid grid-cols-[7rem_auto_1fr_1fr] items-center gap-2">
                  <span>{hour.day}</span>
                  <label className="text-xs"><input type="checkbox" checked={!hour.closed} onChange={(event) => {
                    const hours = [...draft.hours];
                    hours[index] = { ...hour, closed: !event.target.checked };
                    patch({ hours });
                  }} /> Open</label>
                  <input className="field" type="time" value={hour.open} disabled={hour.closed} onChange={(event) => {
                    const hours = [...draft.hours];
                    hours[index] = { ...hour, open: event.target.value };
                    patch({ hours });
                  }} />
                  <input className="field" type="time" value={hour.close} disabled={hour.closed} onChange={(event) => {
                    const hours = [...draft.hours];
                    hours[index] = { ...hour, close: event.target.value };
                    patch({ hours });
                  }} />
                </div>
              ))}
            </div>
            <div className="rounded-3xl bg-mist p-4">
              <p className="font-bold">Ready to activate {draft.businessName || "your receptionist"}</p>
              <p className="mt-1 text-mute">{draft.plan} plan · voice {draft.voiceId} · summaries to {draft.summaryEmail || "your inbox"} · divert from {compact}</p>
            </div>
          </div>
        ) : null}

        {error ? <p className="mt-4 text-sm font-semibold text-[#B42318]">{error}</p> : null}
        <div className="mt-6 flex justify-between gap-3">
          <button type="button" className="btn-secondary" onClick={() => setStep((value) => Math.max(1, value - 1))} disabled={step === 1}>Back</button>
          {step < 7 ? (
            <button type="button" className="btn-primary" onClick={next}>
              {step === 1 && !paid && stripePaymentLink(draft.plan) ? "Continue to payment" : "Continue"}
            </button>
          ) : (
            <button type="button" className="btn-primary" onClick={() => void activate()} disabled={saving}>{saving ? "Activating…" : "Activate receptionist"}</button>
          )}
        </div>
      </div>
    </div>
  );
}
