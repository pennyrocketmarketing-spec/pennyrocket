-- Demo workspace. Inserts only when receptionists is empty, so re-running does nothing.
-- The Next.js server performs the same empty-table check with lib/seed.ts on first use.
-- Apply supabase/schema.sql before this file.

do $$
begin
  if (select count(*) from public.receptionists) > 0 then
    raise notice 'PennyRocket seed skipped: receptionists already has rows.';
    return;
  end if;

  insert into public.receptionists (
    id, kind, sample, business_name, website_url, description, services, plan_tier,
    greeting, summary_email, receptionist_name, voice, tone, instructions,
    pronunciation_rules, faqs_policies, capture_fields, existing_phone, forwarding_number,
    hours, calendar_integrations, webhook_url, api_key, active
  ) values
  (
    'rcp_product', 'product', true, 'PennyRocket', 'https://pennyrocket.co.uk',
    'PennyRocket answers business calls for UK small and medium firms.',
    '["AI receptionist","Appointment booking","Call summaries"]'::jsonb,
    'unlimited',
    'Hello, you have reached PennyRocket. I am Ava. How can I help?',
    'hello@pennyrocket.co.uk', 'Ava', 'ava', 'Warm',
    'Offer a demo callback. Prices exclude VAT. The first month is free.',
    '[{"word":"PennyRocket","say":"Penny Rocket"}]'::jsonb,
    '{"faqs":[],"policies":"Do not take card numbers."}'::jsonb,
    '["name","company","phone","email","reason"]'::jsonb,
    '0800 188 2140', '0808 168 2140',
    '[]'::jsonb,
    '{"google":true,"outlook":true,"calcom":true,"calendly":true}'::jsonb,
    '', 'pr_live_product_demo_key', true
  ),
  (
    'rcp_hale', 'business', true, 'Hale & Birch', 'https://haleandbirch.example',
    'Independent accountants in Manchester.',
    '["Year-end accounts","Bookkeeping","VAT returns","Payroll","Self assessment"]'::jsonb,
    'plus',
    'Good morning, Hale and Birch. You are speaking with Ava. How can I help?',
    'hello@haleandbirch.example', 'Ava', 'ava', 'Warm',
    'Always offer a twenty-minute introductory call. Never quote a fee.',
    '[{"word":"Hale & Birch","say":"Hale and Birch"}]'::jsonb,
    '{"faqs":[{"id":"faq_payroll","question":"Do you run payroll?","answer":"Yes. Payroll is run monthly."}],"policies":"No tax advice on the reception line."}'::jsonb,
    '["name","company","phone","email","reason"]'::jsonb,
    '0161 496 0128', '0333 041 2188',
    '[{"day":"Monday","closed":false,"open":"09:00","close":"17:30"},{"day":"Tuesday","closed":false,"open":"09:00","close":"17:30"},{"day":"Wednesday","closed":false,"open":"09:00","close":"17:30"},{"day":"Thursday","closed":false,"open":"09:00","close":"17:30"},{"day":"Friday","closed":false,"open":"09:00","close":"17:30"},{"day":"Saturday","closed":true,"open":"09:00","close":"17:30"},{"day":"Sunday","closed":true,"open":"09:00","close":"17:30"}]'::jsonb,
    '{"google":true,"outlook":false,"calcom":false,"calendly":false}'::jsonb,
    '', 'pr_live_sample_hale', true
  );

  insert into public.calls (
    id, receptionist_id, conversation_id, source, caller_name, caller_company, caller_phone, caller_email,
    duration_seconds, intent, sentiment, summary, transcript, captured_fields, email_summary_preview,
    booked_slot, voice_id, started_at, ended_at, created_at
  ) values (
    'call_seed_1', 'rcp_hale', 'conv_seed_1', 'dashboard-test',
    'Priya Shah', 'Shah Interiors', '07700 900218', 'priya@shahinteriors.example',
    146, 'Booking', 'positive',
    'Priya Shah booked a twenty-minute intro for Thursday at 10am.',
    '[{"role":"assistant","content":"Good morning, Hale and Birch."},{"role":"user","content":"I need an accountant. Thursday at 10am."}]'::jsonb,
    '{"name":"Priya Shah","company":"Shah Interiors","phone":"07700 900218","email":"priya@shahinteriors.example","slot":"Thursday at 10am"}'::jsonb,
    'Subject: New call — Priya Shah — Booking',
    'Thursday at 10am', 'ava', now() - interval '1 day', now() - interval '1 day' + interval '146 seconds', now() - interval '1 day'
  );

  insert into public.leads (
    id, type, plan_tier, name, company, email, phone, preferred_time, notes, status, source, created_at
  ) values
  (
    'lead_porter', 'callback', 'plus', 'James Porter', 'Porter Plumbing',
    'james@porterplumbing.example', '0113 496 2201', 'Tomorrow at 11am',
    'Wants to hear a missed-call scenario for a two-engineer plumbing firm.',
    'new', 'Book a callback', now() - interval '3 hours'
  ),
  (
    'lead_bloom', 'trial_signup', 'unlimited', 'Nina Shah', 'Bloom Dental',
    'nina@bloomdental.example', '0161 496 1188', 'This week',
    'Started Unlimited for a two-site dental practice.',
    'contacted', 'Setup wizard', now() - interval '2 days'
  ),
  (
    'lead_grant', 'demo_call', 'plus', 'Oliver Grant', 'Grant Kitchens',
    'oliver@grantkitchens.example', '07700 900654', 'Monday at 9:30am',
    'Booked from the live demo.',
    'new', 'Live demo', now() - interval '1 day'
  );

  insert into public.appointments (
    id, receptionist_id, caller_name, caller_phone, caller_email, company,
    scheduled_for, notes, status, calendar_provider, source, created_at
  ) values (
    'apt_priya', 'rcp_hale', 'Priya Shah', '07700 900218', 'priya@shahinteriors.example',
    'Shah Interiors', 'Thursday at 10am', 'Limited company setup', 'confirmed', 'google',
    'Sample call', now() - interval '1 day'
  );
end $$;
