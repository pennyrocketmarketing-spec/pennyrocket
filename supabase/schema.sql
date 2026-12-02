-- PennyRocket workspace schema for Supabase Postgres.
-- Safe to run more than once in the Supabase SQL editor.
-- The server uses the service role key and bypasses row level security.
-- Do not put that key in a NEXT_PUBLIC_ variable.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id text primary key,
  name text not null,
  email text not null unique,
  role text not null default 'customer' check (role in ('owner', 'customer')),
  pin_hash text,
  active_receptionist_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.receptionists (
  id text primary key,
  user_id text,
  kind text not null default 'business' check (kind in ('product', 'business')),
  sample boolean not null default false,
  business_name text not null,
  website_url text not null default '',
  description text not null default '',
  services jsonb not null default '[]'::jsonb,
  plan_tier text not null default 'plus' check (plan_tier in ('lite', 'plus', 'unlimited')),
  greeting text not null default '',
  summary_email text not null default '',
  receptionist_name text not null default 'Ava',
  voice text not null default 'ava',
  tone text not null default 'Warm',
  instructions text not null default '',
  pronunciation_rules jsonb not null default '[]'::jsonb,
  faqs_policies jsonb not null default '{"faqs":[],"policies":""}'::jsonb,
  capture_fields jsonb not null default '["name","phone","email","reason"]'::jsonb,
  existing_phone text not null default '',
  forwarding_number text not null default '',
  forwarding_notes text not null default '',
  hours jsonb not null default '[]'::jsonb,
  calendar_integrations jsonb not null default '{"google":false,"outlook":false,"calcom":false,"calendly":false}'::jsonb,
  webhook_url text not null default '',
  api_key text not null default '',
  timezone text not null default 'Europe/London',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sessions (
  token text primary key,
  user_id text not null references public.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.calls (
  id text primary key,
  receptionist_id text not null references public.receptionists (id) on delete cascade,
  conversation_id text,
  source text not null default 'marketing-demo',
  caller_name text,
  caller_company text,
  caller_phone text,
  caller_email text,
  duration_seconds integer not null default 0,
  intent text not null default '',
  sentiment text not null default 'neutral' check (sentiment in ('positive', 'neutral', 'negative')),
  summary text not null default '',
  transcript jsonb not null default '[]'::jsonb,
  captured_fields jsonb not null default '{}'::jsonb,
  email_summary_preview text not null default '',
  booked_slot text,
  voice_id text,
  started_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.leads (
  id text primary key,
  type text not null check (type in ('callback', 'trial_signup', 'demo_call', 'message')),
  plan_tier text check (plan_tier in ('lite', 'plus', 'unlimited')),
  name text not null,
  company text,
  email text,
  phone text,
  preferred_time text,
  notes text,
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  source text not null default '',
  conversation_id text,
  receptionist_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.appointments (
  id text primary key,
  receptionist_id text not null references public.receptionists (id) on delete cascade,
  call_id text references public.calls (id) on delete set null,
  lead_id text,
  conversation_id text,
  caller_name text not null,
  caller_phone text,
  caller_email text,
  company text,
  scheduled_for text not null,
  notes text,
  status text not null default 'confirmed' check (status in ('confirmed', 'pending', 'cancelled')),
  calendar_provider text,
  source text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.webhook_tests (
  id text primary key,
  receptionist_id text not null,
  url text not null,
  status integer,
  ok boolean not null default false,
  response_snippet text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.billing_events (
  id text primary key,
  type text not null,
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id text primary key,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  email text,
  plan_tier text check (plan_tier is null or plan_tier in ('lite', 'plus', 'unlimited')),
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.twilio_calls (
  call_sid text primary key,
  receptionist_id text not null,
  from_number text,
  messages jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Upgrade path if an earlier draft of a table is already present.
alter table public.users add column if not exists pin_hash text;
alter table public.users add column if not exists active_receptionist_id text;
alter table public.receptionists add column if not exists user_id text;
alter table public.receptionists add column if not exists kind text not null default 'business';
alter table public.receptionists add column if not exists sample boolean not null default false;
alter table public.receptionists add column if not exists description text not null default '';
alter table public.receptionists add column if not exists services jsonb not null default '[]'::jsonb;
alter table public.receptionists add column if not exists instructions text not null default '';
alter table public.receptionists add column if not exists pronunciation_rules jsonb not null default '[]'::jsonb;
alter table public.receptionists add column if not exists faqs_policies jsonb not null default '{"faqs":[],"policies":""}'::jsonb;
alter table public.receptionists add column if not exists capture_fields jsonb not null default '[]'::jsonb;
alter table public.receptionists add column if not exists existing_phone text not null default '';
alter table public.receptionists add column if not exists forwarding_number text not null default '';
alter table public.receptionists add column if not exists forwarding_notes text not null default '';
alter table public.receptionists add column if not exists hours jsonb not null default '[]'::jsonb;
alter table public.receptionists add column if not exists calendar_integrations jsonb not null default '{}'::jsonb;
alter table public.receptionists add column if not exists webhook_url text not null default '';
alter table public.receptionists add column if not exists api_key text not null default '';
alter table public.receptionists add column if not exists timezone text not null default 'Europe/London';
alter table public.receptionists add column if not exists active boolean not null default true;
alter table public.calls add column if not exists conversation_id text;
alter table public.calls add column if not exists source text not null default 'marketing-demo';
alter table public.calls add column if not exists caller_company text;
alter table public.calls add column if not exists captured_fields jsonb not null default '{}'::jsonb;
alter table public.calls add column if not exists email_summary_preview text not null default '';
alter table public.calls add column if not exists booked_slot text;
alter table public.calls add column if not exists voice_id text;
alter table public.calls add column if not exists started_at timestamptz;
alter table public.calls add column if not exists ended_at timestamptz;
alter table public.leads add column if not exists source text not null default '';
alter table public.leads add column if not exists conversation_id text;
alter table public.leads add column if not exists receptionist_id text;
alter table public.appointments add column if not exists call_id text;
alter table public.appointments add column if not exists lead_id text;
alter table public.appointments add column if not exists conversation_id text;
alter table public.appointments add column if not exists calendar_provider text;
alter table public.appointments add column if not exists source text not null default '';

create index if not exists calls_receptionist_created_idx on public.calls (receptionist_id, created_at desc);
create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists appointments_receptionist_idx on public.appointments (receptionist_id, created_at desc);
create index if not exists sessions_user_idx on public.sessions (user_id);

alter table public.users enable row level security;
alter table public.receptionists enable row level security;
alter table public.sessions enable row level security;
alter table public.calls enable row level security;
alter table public.leads enable row level security;
alter table public.appointments enable row level security;
alter table public.webhook_tests enable row level security;
alter table public.billing_events enable row level security;
alter table public.twilio_calls enable row level security;
alter table public.subscriptions enable row level security;

create index if not exists subscriptions_email_idx on public.subscriptions (email);
