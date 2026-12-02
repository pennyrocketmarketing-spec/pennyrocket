# PennyRocket

PennyRocket is an AI receptionist for UK small and medium businesses. This repository is a working Next.js app: marketing site, in-browser live call, seven-step setup, and a dashboard for calls, bookings, and sales leads.

It runs with **no API keys**. Add OpenAI, ElevenLabs, Twilio, or Stripe when you want those providers. Until then, calls are answered by the built-in receptionist, speech uses the browser, and trials are recorded locally.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Useful paths:

| Path | What it is |
| --- | --- |
| `/` | Marketing site |
| `/#live-demo` | Talk to the receptionist in the browser |
| `/demo` | Same call, on its own page |
| `/setup` | Seven-step trial wizard |
| `/dashboard` | Calls, bookings, settings, widget, leads |
| `/contact` | Callback form |
| `/embed` | Receptionist used by the website button |

The dashboard opens on a sample Manchester accountancy workspace, **Hale & Birch**, so the call log is not empty. Finish `/setup` to create your own receptionist and land in the dashboard signed in.

## Scripts

```bash
npm run dev        # local development
npm run build      # production build
npm run start      # serve the production build
npm run lint       # eslint
npm run typecheck  # tsc --noEmit
npm run smoke      # receptionist conversation checks
```

## Environment

Copy `.env.example` to `.env.local`. Every variable is optional.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical URL, Stripe return URLs, widget snippet |
| `NEXT_PUBLIC_SALES_NUMBER` | Sales number in the header |
| `NEXT_PUBLIC_SUPPORT_NUMBER` | Support number in the header |
| `NEXT_PUBLIC_DEMO_NUMBER` | Number shown beside “Talk to the AI” |
| `PENNYROCKET_DATA_DIR` | Where `db.json` is written |
| `PENNYROCKET_DASHBOARD_PASSWORD` | Locks the dashboard. Owner signs in with this password |
| `PENNYROCKET_OWNER_EMAIL` | Email that receives the owner role (all leads, all receptionists) |
| `OPENAI_API_KEY` / `OPENAI_MODEL` | Optional replies for open questions. Booking still uses the local engine |
| `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_*` | Optional neural voices. Otherwise the browser speaks |
| `TWILIO_ACCOUNT_SID` / `TWILIO_AUTH_TOKEN` / `TWILIO_PHONE_NUMBER` | Phone calls. Voice webhook: `POST /api/twilio/voice`. Status: `POST /api/twilio/status` |
| `NEXT_PUBLIC_STRIPE_LINK_LITE` / `_PLUS` / `_UNLIMITED` | Hosted Stripe Payment Links. Empty means the plan button opens setup and does not charge |
| `STRIPE_SECRET_KEY` | Server-only Stripe secret. Used by the webhook to read subscriptions |
| `STRIPE_WEBHOOK_SECRET` | Verifies `POST /api/stripe/webhook`. The route returns 503 until both Stripe secrets are set |
| `SUPABASE_URL` | Supabase project URL. Server-side. `NEXT_PUBLIC_SUPABASE_URL` is accepted if this is blank |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key. Required together with the URL. Never expose it in the browser |

### Plans

| Plan | Price ex VAT | Calls | Adds |
| --- | --- | --- | --- |
| Lite | £39 / month | 30, then £0.49 | Messages, summaries, FAQs |
| Plus | £69 / month | 100, then £0.39 | Appointment booking and calendars |
| Unlimited | £99 / month | Unlimited | Website button, API key, webhooks |

The first month is free. There is no minimum term.

### Locking the dashboard before you put it on the internet

With no password, the dashboard is an open demo, including the sample calls and sales leads. Before a public deploy:

1. Set `PENNYROCKET_DASHBOARD_PASSWORD`.
2. Set `PENNYROCKET_OWNER_EMAIL` to the operator address.
3. Sign in with that email and the password to see every lead.
4. Customers who finish setup get a one-time PIN and only see their own receptionist.

## How the live call works

“Talk to the AI” starts a real conversation in the phone panel.

- Microphone: `SpeechRecognition` when the browser allows it.
- Speaker: `SpeechSynthesis`, or ElevenLabs when a key and voice id are set.
- No microphone: type in the box. Quick prompts send the same way.
- `POST /api/demo/chat` keeps the thread, answers questions about plans, languages, calendars, GDPR, and setup, and uses any receptionist saved in the wizard.
- Give a name, company, phone or email, and a time. The booking is saved and the call ends on a summary card (caller, intent, sentiment, slot, transcript, and the email that would be sent).

Phone calls, once Twilio points at `/api/twilio/voice`, use the same engine. The webhook gathers speech, replies in TwiML, and writes the call into the dashboard. Signature checks run when `TWILIO_AUTH_TOKEN` is set.

## Persistence

Production uses Supabase Postgres. Local development and preview builds keep working with no keys.

When `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY` are both set, demo calls, callback forms, trial signups, the setup wizard, dashboard edits, appointments, leads, and webhook settings are stored in Supabase. `GET /api/health` reports `supabase.configured` and `supabase.connected` and does not return the key or the project URL.

When those variables are absent, the app uses a JSON file instead and does not crash:

- `data/db.json` when the project directory is writable
- `/tmp/pennyrocket/db.json` on Vercel, or if you set `PENNYROCKET_DATA_DIR`
- in-memory if nowhere is writable

### Apply the database

1. Create a Supabase project.
2. Open the SQL editor and run `supabase/schema.sql`. It is safe to run again.
3. Optional: run `supabase/seed.sql`. It inserts the demo workspace only when `receptionists` is empty. If you skip it, the server inserts the same kind of demo data the first time it finds an empty table.
4. In Project Settings → API, copy the project URL and the `service_role` key.
5. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or in the host's environment. Do not prefix the service role key with `NEXT_PUBLIC_`.
6. Restart the app and open `/api/health`. `supabase.connected` should be `true`.

Tables: `receptionists`, `calls`, `appointments`, `leads`, `subscriptions`, plus `users`, `sessions`, `webhook_tests`, `billing_events`, and `twilio_calls`. Row level security is on and there is no anon policy. Only the service role, used on the server, can read and write.

## Voices

Preview clips in `public/voices/` are Microsoft neural recordings, so they play with no API key:

| Persona | Preview voice | Phone (Twilio Polly Neural) |
| --- | --- | --- |
| Ava | en-GB-SoniaNeural | Polly.Amy-Neural |
| Emily | en-GB-LibbyNeural | Polly.Emma-Neural |
| Grace | en-GB-MaisieNeural (Abbi and Bella are not in the current Edge catalog; Maisie is slowed so she stays calm) | Polly.Amy-Neural |
| James | en-GB-RyanNeural | Polly.Brian-Neural |
| Amara | en-NG-EzinneNeural | Polly.Ayanda-Neural |

Live replies try ElevenLabs (`eleven_turbo_v2_5`), then OpenAI `gpt-4o-mini-tts`, then `edge-tts` on the server when Python has that package, then `edge-tts-universal`. The Node package was tested here and does not complete: Microsoft returns 403 and the client waits on the socket, so that attempt is capped and then skipped for the rest of the process. A device voice is only used after those fail. Set `ELEVENLABS_API_KEY` or `OPENAI_API_KEY` on Vercel if you want neural replies for every live sentence.

## Deploy on Vercel

1. Push this repository and import it in Vercel. Framework preset: Next.js.
2. Run `supabase/schema.sql` in the Supabase SQL editor, then set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Also set `NEXT_PUBLIC_SITE_URL` to the production origin.
3. Set `PENNYROCKET_DASHBOARD_PASSWORD` and `PENNYROCKET_OWNER_EMAIL` if the site is public.
4. Deploy. `npm run build` is the build command.
5. Optional: point Twilio’s voice webhook at `https://YOUR_DOMAIN/api/twilio/voice` (HTTP POST) and the status callback at `https://YOUR_DOMAIN/api/twilio/status`.
6. Create live Stripe Payment Links for Lite, Plus, and Unlimited. Set each success URL to `https://YOUR_DOMAIN/setup?plan=lite&checkout=success` (use the matching plan). Put the link URLs in `NEXT_PUBLIC_STRIPE_LINK_LITE`, `NEXT_PUBLIC_STRIPE_LINK_PLUS`, and `NEXT_PUBLIC_STRIPE_LINK_UNLIMITED`.
7. Point a Stripe webhook at `https://YOUR_DOMAIN/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.updated`, and `customer.subscription.deleted`. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`.
8. Re-run `supabase/schema.sql` so `public.subscriptions` exists. It is safe to run the whole file again. Owner dashboard lists those subscriptions.

The website call button is the script on **Widget & API** in the dashboard. It loads `/widget.js` and opens `/embed`.

## Before you advertise

- The review carousel is labelled as illustrative. Replace it with verified reviews.
- Put your company number and address on the privacy, terms, and GDPR pages.
- The sales and demo numbers are placeholders until Twilio is connected. `tel:` links dial them; the browser demo does not need them.

## Project map

- `app/(marketing)` — site, demo, setup, contact, legal
- `app/dashboard` — operator and customer workspace
- `app/api` — chat, calls, leads, scrape, receptionist, Twilio, Stripe, webhooks
- `lib/engine.ts` — booking and answers with no API key
- `lib/store.ts` — JSON workspace
- `scripts/smoke.ts` — conversation checks
