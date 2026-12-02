export interface MarketingFaq {
  q: string;
  a: string;
}

export const MARKETING_FAQS: MarketingFaq[] = [
  {
    q: "What is PennyRocket?",
    a: "PennyRocket is an AI receptionist for UK small and medium businesses. It answers the phone in a natural voice, handles real questions from the notes you give it, takes messages, books appointments on the plans that include a diary, and emails you a summary when the call ends. Callers can also reach the same receptionist from a button on your website.",
  },
  {
    q: "Is it actually useful for a small business?",
    a: "Yes, if calls come in while you are on a job, with a patient, or finished for the day. A missed call is often a missed booking. PennyRocket picks up every time, captures the caller's name and number, and gives you a short note you can act on. Trades, clinics, salons, agencies, and professional firms use it so the phone is covered without hiring a full-time receptionist.",
  },
  {
    q: "How much does it cost?",
    a: "Lite is £39 a month for 30 calls, then £0.49 a call. Plus is £69 a month for 100 calls, then £0.39 a call, and adds appointment booking. Unlimited is £99 a month with no call cap, and adds the website call button and API integrations. Prices exclude VAT. Every plan starts with one month free.",
  },
  {
    q: "How does the free trial work?",
    a: "You set the receptionist up in the wizard and use it for a month without a contract. Cancel from the dashboard before the month ends and you will not be billed. If Stripe is connected on your deployment, billing starts only after the trial. If it is not connected yet, the trial is recorded in your workspace and no card is taken.",
  },
  {
    q: "Can I keep my existing number?",
    a: "Yes. You keep the number customers already know and forward it to your PennyRocket number. The setup wizard shows the divert steps, including the usual UK *21* code and the cancel code #21#, and reminds you to confirm the exact steps with your current provider. Porting the number itself can be arranged once Twilio telephony is connected.",
  },
  {
    q: "What can it integrate with?",
    a: "Calendars on Plus and Unlimited: Google Calendar, Outlook, Cal.com, and Calendly. Unlimited also includes a website call button, a workspace API key, and outbound webhooks you can point at a CRM such as HubSpot or Salesforce, or at Zapier. Email summaries are included on every plan.",
  },
  {
    q: "Which calendars can it book into?",
    a: "Google Calendar, Microsoft Outlook, Cal.com, and Calendly. You turn each one on in the dashboard and set the hours the receptionist is allowed to offer. In this app, booked slots are saved to your PennyRocket calendar immediately. Pushing those events into the external calendar happens when that integration's account is connected.",
  },
  {
    q: "Do I need technical skills to set it up?",
    a: "No. The wizard is seven steps: plan, website, greeting, voice, tone, FAQs, and call forwarding. Most owners finish it in under a minute. You can type the business description yourself if the website fetch cannot reach the site. The dashboard is where you edit anything later.",
  },
  {
    q: "How natural is the voice?",
    a: "There are five neural voices: Ava, Emily, Grace, James, and Amara. Previews are recorded Microsoft neural voices and play on any device without an extra key. Ava, Emily, and Grace are British women, James is a British man, and Amara speaks warm Nigerian English. Live replies use ElevenLabs if that key is set, otherwise OpenAI speech, otherwise Microsoft neural speech when the server can reach it. A device voice is only the last resort. Phone calls through Twilio use Amazon Polly Neural voices matched to the persona.",
  },
  {
    q: "What happens if it cannot answer?",
    a: "It says so, then offers a message or a callback. It will not invent prices, medical advice, or legal advice that you have not written down. You can add a fallback person and number in the instructions, and during opening hours the receptionist can offer to pass the caller across. Every one of those calls still produces a transcript and an email summary.",
  },
  {
    q: "Is PennyRocket GDPR compliant?",
    a: "It is built for UK GDPR. You decide which caller details are captured. Transcripts stay in your workspace. PennyRocket does not sell caller data. Audio recording is off until a phone provider is connected, and callers should be told when recording is on. The GDPR page describes the controller and processor roles, retention, and deletion. Hosting can sit in the UK or EU.",
  },
  {
    q: "Are calls recorded?",
    a: "Transcripts of web and demo calls are stored so you can read them in the dashboard. Audio recording is off by default. When you connect Twilio, turn recording on only if you need it, announce it to the caller, and set how long audio is kept. You can delete a transcript from the workspace data if a caller asks you to.",
  },
  {
    q: "What do call summaries include?",
    a: "Each summary has the caller name, company, phone, and email if they gave them, why they called, the sentiment of the call, any time that was booked, a short recap, and the full transcript. The dashboard also shows the email exactly as it would be sent to the summary address you set in the wizard.",
  },
  {
    q: "Can it book appointments?",
    a: "Yes on Plus and Unlimited, and in the PennyRocket sales demo. The receptionist collects the name, a phone number or email, and a time, then saves the booking to your calendar in the dashboard. Lite takes a callback request instead of writing to the diary. You choose the hours it is allowed to offer.",
  },
  {
    q: "Is there a contract?",
    a: "No minimum term. Plans are monthly, the first month is free, and you can cancel online at any time. Extra calls on Lite and Plus are billed at the rate shown on the pricing card. Unlimited does not charge per call.",
  },
  {
    q: "Does it work 24/7 or only out of hours?",
    a: "Either. It can answer around the clock, or only when you are shut, and take messages overnight while your team answers during the day. Business hours are set in the wizard and can be changed in the dashboard. The receptionist uses those hours when it talks about when a person is available.",
  },
  {
    q: "How is this different from a phone menu?",
    a: "A phone menu makes people listen to options and press keys. A lot of them hang up. PennyRocket talks with the caller, answers from your questions and policies, takes a proper message, and books a time when that is switched on. Callers can still be passed to a person. There is no 'press 1 for sales' unless you ask for a keypad route.",
  },
];
