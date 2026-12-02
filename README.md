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
| `STRIPE_SECRET_KEY` / `STRIPE_PRICE_LITE` / `STRIPE_PRICE_PLUS` / `STRIPE_PRICE_UNLIMITED` | Subscription checkout with a 30-day trial |
| `STRIPE_WEBHOOK_SECRET` | `POST /api/stripe/webhook` |
| `DATABASE_URL` / Supabase keys | Reserved. The app does **not** connect them yet; see Persistence |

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

The workspace is a JSON file:

- `data/db.json` when the project directory is writable
- `/tmp/pennyrocket/db.json` on Vercel, or if you set `PENNYROCKET_DATA_DIR`
- in-memory if nowhere is writable, so a request still succeeds

`/tmp` on Vercel is per instance and ephemeral. Fine for a demo. For a real multi-instance deploy, replace `readDb` / `writeDb` in `lib/store.ts` with Postgres or Supabase using `DATABASE_URL`. The app logs a warning if `DATABASE_URL` is set and still using JSON, so it will not pretend the database is connected.

Suggested tables when you make that move: `users`, `sessions`, `receptionists`, `calls`, `leads`, `appointments`, `webhook_tests`, `billing_events`.

## Deploy on Vercel

1. Push this repository and import it in Vercel. Framework preset: Next.js.
2. Add the environment variables you actually use. At minimum set `NEXT_PUBLIC_SITE_URL` to the production origin.
3. Set `PENNYROCKET_DASHBOARD_PASSWORD` and `PENNYROCKET_OWNER_EMAIL` if the site is public.
4. Deploy. `npm run build` is the build command.
5. Optional: point Twilio’s voice webhook at `https://YOUR_DOMAIN/api/twilio/voice` (HTTP POST) and the status callback at `https://YOUR_DOMAIN/api/twilio/status`.
6. Optional: create monthly GBP prices in Stripe, set the price ids, and point a webhook at `https://YOUR_DOMAIN/api/stripe/webhook` for `checkout.session.completed` and `customer.subscription.*`.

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
