import Link from "next/link";
import { PlanCheckoutButton } from "./PlanCheckoutButton";
import {
  CalendarCheck,
  Check,
  Forward,
  Globe,
  Headphones,
  KeyRound,
  Languages,
  Mail,
  MessageSquareText,
  Phone,
  ShieldCheck,
  Sparkles,
  Timer,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { PLANS } from "@/lib/plans";

const steps = [
  ["Choose your plan", "Lite, Plus, or Unlimited. The first month is free on all three."],
  ["Add your website", "We read the public page and draft your description. You can edit every line."],
  ["Set the greeting", "Write how you want the phone answered, and where summaries should land."],
  ["Pick a voice", "Ava, Emily, Grace, James, or Amara, with a live preview."],
  ["Set the tone", "Instructions, pronunciation, and the words the brand cares about."],
  ["Add the knowledge", "FAQs, policies, and the caller details you actually want captured."],
  ["Forward your number", "Keep the number customers know, then activate and test it."],
];

const features: [LucideIcon, string, string][] = [
  [Phone, "24/7 call answering", "Picks up when you are with a customer, on a job, or finished for the day."],
  [Globe, "Instant website learning", "Paste a URL and the wizard drafts services and a description from the public page."],
  [Sparkles, "Custom greeting", "The first sentence is yours, including the business name and how formal you want to sound."],
  [Languages, "Brand pronunciation", "Teach unusual names, product lines, and abbreviations so they are spoken properly."],
  [MessageSquareText, "FAQ and policy knowledge", "Answers stay inside the notes you write. If it is not there, the receptionist takes a message."],
  [Headphones, "Caller detail capture", "Choose name, company, phone, email, and the reason for the call."],
  [Mail, "Instant email summaries", "A short recap, the captured fields, and the transcript, ready when you hang up."],
  [CalendarCheck, "Calendar booking", "Google Calendar, Outlook, Cal.com, and Calendly on Plus and Unlimited."],
  [Phone, "Website call button", "A floating button on Unlimited that opens the same receptionist in the browser."],
  [Workflow, "API and CRM webhooks", "Send the finished call to HubSpot, Salesforce, Zapier, or your own endpoint."],
  [ShieldCheck, "GDPR and EU hosting", "You choose what is stored. Transcripts stay in your workspace. Audio recording is off until you connect a phone provider."],
  [Forward, "Keep your existing number", "Forward the line customers already know. The wizard shows the divert steps."],
];

const included = [
  "Dedicated phone number",
  "Call history and summaries",
  "Customise your setup",
  "Strict data privacy",
  "First month free",
];

export function Impression() {
  return (
    <section className="px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-3xl text-center">
        <h2 className="text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">Make a great impression with every call</h2>
        <p className="mt-4 text-lg leading-8 text-[#51608A]">
          Keep the tone sharp and the details tidy, however busy the day gets. PennyRocket answers like a trained member of the team.
        </p>
      </div>
      <div className="mx-auto mt-10 grid max-w-6xl gap-6 rounded-[32px] bg-[#00164D] p-6 text-white sm:p-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-xs font-bold tracking-[0.16em] text-[#9DB7FF]">AFTER EVERY CALL</p>
          <h3 className="mt-3 text-3xl font-extrabold tracking-tight">The summary is waiting before you call them back.</h3>
          <ul className="mt-6 space-y-3 text-sm text-white/80">
            {["Who called, and from which company", "What they wanted, in one paragraph", "The time that was booked, if there was one", "The full transcript when you need the detail"].map((item) => (
              <li key={item} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0" /> {item}</li>
            ))}
          </ul>
        </div>
        <div className="rounded-[24px] bg-white p-5 text-[#15224B]">
          <p className="text-xs font-bold text-[#1450E0]">EMAIL SUMMARY</p>
          <p className="mt-2 font-bold">New call — Priya Shah — Booking</p>
          <p className="mt-3 text-sm leading-6 text-[#51608A]">
            Priya called Bloom Dental to move a hygiene visit. Ava offered Thursday at 10:20, captured the mobile, and marked the sentiment as positive.
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-2xl bg-mist p-3"><span className="block text-mute">Booked</span><strong>Thu 10:20</strong></div>
            <div className="rounded-2xl bg-mist p-3"><span className="block text-mute">Duration</span><strong>2m 11s</strong></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section id="how-it-works" className="px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">HOW IT WORKS</p>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">Set up in under 60 seconds</h2>
          <p className="mt-3 text-[#51608A]">Seven steps, then you are in the dashboard on a live test call. No developer required.</p>
        </div>
        <ol className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {steps.map(([title, copy], index) => (
            <li key={title} className="rounded-[28px] bg-white p-5 shadow-card ring-1 ring-[#E7EEF9]">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-[#EAF2FF] text-sm font-extrabold text-[#1450E0]">{index + 1}</span>
              <h3 className="mt-4 font-extrabold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-mute">{copy}</p>
              <Link href={`/setup?step=${index + 1}`} className="mt-4 inline-flex text-sm font-bold text-[#1450E0]">
                Start this step
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function Features() {
  return (
    <section id="features" className="px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-2xl text-4xl font-extrabold tracking-tight text-navy">Everything a good receptionist does, without the hold music.</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(([Icon, title, copy]) => (
            <article key={String(title)} className="rounded-[28px] bg-white p-5 ring-1 ring-[#E7EEF9]">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#EAF2FF] text-[#1450E0]">
                <Icon size={18} />
              </span>
              <h3 className="mt-4 font-extrabold text-navy">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-mute">{copy}</p>
            </article>
          ))}
        </div>
        <div className="mt-8 rounded-[28px] bg-[#F3F7FF] p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-navy"><Timer size={16} /> Ready in under 60 seconds · <KeyRound size={16} /> API key on Unlimited</div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Google Calendar", "Outlook", "Cal.com", "Calendly", "HubSpot", "Salesforce", "Zapier", "Slack", "Xero", "Twilio"].map((name) => (
              <span key={name} className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-[#24315C] ring-1 ring-[#E4ECFF]">{name}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Pricing() {
  return (
    <section id="pricing" className="px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-extrabold tracking-tight text-navy sm:text-5xl">Flexible AI receptionist packages for every business</h2>
          <p className="mt-3 text-[#51608A]">Find the right fit and get your first month free. No contract. Cancel any time. Prices exclude VAT.</p>
        </div>
        <div className="mt-8 rounded-[28px] bg-[#F4F7FF] px-5 py-4">
          <p className="text-sm font-bold text-navy">Always included</p>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#24315C]">
            {included.map((item) => (
              <li key={item} className="inline-flex items-center gap-2"><Check size={16} className="text-[#1450E0]" /> {item}</li>
            ))}
          </ul>
        </div>
        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {PLANS.map((plan) => (
            <article key={plan.id} className={plan.recommended ? "relative rounded-[28px] border-2 border-[#00164D] bg-white p-6 shadow-card" : "rounded-[28px] border border-[#E4EAF5] bg-white p-6"}>
              {plan.recommended ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#00164D] px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-white">RECOMMENDED</span>
              ) : null}
              <h3 className="text-xl font-extrabold text-navy">{plan.name}</h3>
              <p className="mt-2 min-h-12 text-sm text-mute">{plan.blurb}</p>
              <p className="mt-4 text-5xl font-extrabold tracking-tight text-navy">£{plan.price}<span className="text-base font-semibold text-mute">/mo</span></p>
              <p className="text-xs font-semibold text-mute">ex VAT · {plan.calls} · extra calls {plan.extra}</p>
              <ul className="mt-5 space-y-2 text-sm text-[#24315C]">
                {[...plan.includes, ...plan.adds].map((item) => (
                  <li key={item} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-[#1450E0]" /> {item}</li>
                ))}
              </ul>
              <PlanCheckoutButton plan={plan.id} className="btn-primary mt-6 w-full">Start free trial</PlanCheckoutButton>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="px-4 py-16 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-[32px] bg-[#00164D] px-8 py-10 text-white sm:flex-row sm:items-center">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Put PennyRocket on the line this afternoon.</h2>
          <p className="mt-2 max-w-xl text-sm text-white/75">The wizard takes about a minute. Then you can call your own receptionist from the dashboard.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/setup" className="btn-white">Try for free</Link>
          <a href="#live-demo" className="btn border border-white/30 text-white">Talk to the AI</a>
        </div>
      </div>
    </section>
  );
}
