import type { CallRecord, DB, Lead, Receptionist } from "./types";
import { defaultHours } from "./types";
import { apiKey } from "./utils";

function hoursAgo(days: number, hour: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(hour, 12, 0, 0);
  return date.toISOString();
}

function ended(start: string, seconds: number) {
  return new Date(new Date(start).getTime() + seconds * 1000).toISOString();
}

const haleFaqs = [
  {
    id: "faq_vat",
    question: "When is the VAT return due?",
    answer: "VAT returns are usually due one calendar month and seven days after the quarter ends. Hale and Birch will confirm the exact date for your scheme on a booked call.",
  },
  {
    id: "faq_new",
    question: "Do you take on new limited companies?",
    answer: "Yes. New limited companies start with a twenty-minute introductory call. The partner confirms fees after that call, not on the phone with the receptionist.",
  },
  {
    id: "faq_sa",
    question: "Can you file a self assessment?",
    answer: "Yes. Sole traders and directors can book a self assessment review. Please have your UTR ready for the accountant, but do not read the full number out if you would rather not.",
  },
  {
    id: "faq_payroll",
    question: "Do you run payroll?",
    answer: "Yes. Payroll is run monthly for clients on the payroll service. New payroll clients need an introductory call before the first pay run.",
  },
];

export const PRODUCT_ID = "rcp_product";
export const HALE_ID = "rcp_hale";

function productReceptionist(at: string): Receptionist {
  return {
    id: PRODUCT_ID,
    userId: null,
    kind: "product",
    sample: true,
    businessName: "PennyRocket",
    websiteUrl: "https://pennyrocket.co.uk",
    description:
      "PennyRocket answers business calls for UK small and medium firms, takes messages, books appointments, and emails a summary when the call ends.",
    services: ["AI receptionist", "Appointment booking", "Call summaries", "Website call button", "Call forwarding"],
    plan: "unlimited",
    greeting:
      "Hello, you've reached PennyRocket. I'm Ava, the virtual receptionist. I can talk you through plans, languages, calendars, and GDPR, or book a demo with the team. What would you like to do?",
    summaryEmail: "hello@pennyrocket.co.uk",
    receptionistName: "Ava",
    voiceId: "ava",
    tone: "Warm",
    instructions:
      "Offer a demo callback when the caller is unsure. Never invent a discount. Prices are ex VAT. The first month is free and there is no contract.",
    pronunciations: [
      { word: "PennyRocket", say: "Penny Rocket" },
      { word: "GDPR", say: "G D P R" },
      { word: "Calendly", say: "Calendly" },
    ],
    faqs: [],
    policies: "Do not take card numbers. Direct privacy questions to the GDPR page. Recording of audio is off by default.",
    captureFields: ["name", "company", "phone", "email", "reason"],
    existingPhone: "0800 188 2140",
    pennyrocketNumber: "0808 168 2140",
    forwardingNotes: "Sales and demo line shown on the marketing site.",
    hours: defaultHours().map((hour) => ({ ...hour, closed: false, open: "00:00", close: "23:59" })),
    calendars: { google: true, outlook: true, calcom: true, calendly: true },
    webhookUrl: "",
    apiKey: "pr_live_product_demo_key",
    timezone: "Europe/London",
    active: true,
    createdAt: at,
    updatedAt: at,
  };
}

function haleReceptionist(at: string): Receptionist {
  return {
    id: HALE_ID,
    userId: null,
    kind: "business",
    sample: true,
    businessName: "Hale & Birch",
    websiteUrl: "https://haleandbirch.example",
    description:
      "Hale and Birch is an independent accountancy firm in Manchester. We look after year-end accounts, bookkeeping, VAT, payroll, and self assessment for small companies and sole traders.",
    services: ["Year-end accounts", "Bookkeeping", "VAT returns", "Payroll", "Self assessment", "Limited company setup"],
    plan: "plus",
    greeting:
      "Good morning, Hale and Birch. You're speaking with Ava. I can book a meeting with an accountant, answer a common question, or take a message. How can I help?",
    summaryEmail: "hello@haleandbirch.example",
    receptionistName: "Ava",
    voiceId: "ava",
    tone: "Warm",
    instructions:
      "Always offer a twenty-minute introductory call for new clients. Never quote a fee. Pronounce the firm as Hale and Birch.",
    pronunciations: [
      { word: "Hale & Birch", say: "Hale and Birch" },
      { word: "SA302", say: "S A three oh two" },
    ],
    faqs: haleFaqs,
    policies:
      "We do not give tax advice on the reception line. Book a qualified accountant for advice. Do not ask callers for full card numbers or passwords.",
    captureFields: ["name", "company", "phone", "email", "reason"],
    existingPhone: "0161 496 0128",
    pennyrocketNumber: "0333 041 2188",
    forwardingNotes: "Forward the Manchester office number to the PennyRocket number.",
    hours: defaultHours(),
    calendars: { google: true, outlook: false, calcom: false, calendly: false },
    webhookUrl: "",
    apiKey: apiKey(),
    timezone: "Europe/London",
    active: true,
    createdAt: at,
    updatedAt: at,
  };
}

function call(partial: Omit<CallRecord, "createdAt"> & { createdAt?: string }): CallRecord {
  return { ...partial, createdAt: partial.createdAt || partial.endedAt };
}

export function createSeed(): DB {
  const at = new Date().toISOString();
  const calls: CallRecord[] = [];

  const samples: Array<{
    days: number;
    hour: number;
    duration: number;
    name: string;
    company?: string;
    phone?: string;
    email?: string;
    intent: string;
    sentiment: CallRecord["sentiment"];
    slot?: string;
    summary: string;
    lines: Array<[ "user" | "assistant", string]>;
  }> = [
    {
      days: 1,
      hour: 9,
      duration: 146,
      name: "Priya Shah",
      company: "Shah Interiors",
      phone: "07700 900218",
      email: "priya@shahinteriors.example",
      intent: "Booking",
      sentiment: "positive",
      slot: "Thursday at 10am",
      summary: "Priya Shah called to move her limited company to Hale and Birch. Ava booked a twenty-minute intro on Thursday at 10am and captured her mobile and email.",
      lines: [
        ["assistant", "Good morning, Hale and Birch. You're speaking with Ava. How can I help?"],
        ["user", "Hi, I'm Priya Shah from Shah Interiors. We've just incorporated and need an accountant."],
        ["assistant", "Congratulations. New companies start with a twenty-minute introductory call, and the partner confirms fees after that. What day and time suits you?"],
        ["user", "Thursday at 10am please. My email is priya@shahinteriors.example and my mobile is 07700 900218."],
        ["assistant", "You're booked in, Priya. That's Thursday at 10am with Hale and Birch."],
      ],
    },
    {
      days: 1,
      hour: 14,
      duration: 98,
      name: "Owen Clarke",
      company: "Clarke Joinery",
      phone: "0161 496 7781",
      intent: "Services",
      sentiment: "neutral",
      summary: "Owen asked when his VAT return is due. Ava explained the usual one-month-and-seven-days rule and offered a review. He said he would call back with his papers.",
      lines: [
        ["assistant", "Good afternoon, Hale and Birch. You're speaking with Ava."],
        ["user", "When is the VAT return due? It's Owen from Clarke Joinery."],
        ["assistant", "VAT returns are usually due one calendar month and seven days after the quarter ends. The team will confirm your exact date on a booked call."],
        ["user", "I'll ring back when I've got the papers. Thanks."],
      ],
    },
    {
      days: 2,
      hour: 19,
      duration: 124,
      name: "Helen Okonkwo",
      company: "Okonkwo Studio",
      phone: "07700 900442",
      email: "helen@okonkwo.example",
      intent: "Booking",
      sentiment: "positive",
      slot: "Tomorrow morning",
      summary: "Helen called after hours about monthly payroll for three staff. Ava booked a callback for tomorrow morning and emailed the summary to the partners.",
      lines: [
        ["assistant", "Good evening, Hale and Birch. You're speaking with Ava. The team is out of the office, and I can book a time or take a message."],
        ["user", "I need payroll for three people. I'm Helen Okonkwo, 07700 900442, helen@okonkwo.example."],
        ["assistant", "Payroll is run monthly. New payroll clients start with an introductory call. What day and time suits you?"],
        ["user", "Tomorrow morning."],
        ["assistant", "You're booked in, Helen. That's tomorrow morning with Hale and Birch."],
      ],
    },
    {
      days: 3,
      hour: 11,
      duration: 76,
      name: "Mark Fellows",
      phone: "07700 900903",
      intent: "General enquiry",
      sentiment: "neutral",
      summary: "Mark asked for a copy of an SA302 for a mortgage. Ava took his number and told him a client manager would send it securely rather than reading figures out on the call.",
      lines: [
        ["assistant", "Hello, Hale and Birch, Ava speaking."],
        ["user", "Can someone email my SA302? It's Mark Fellows, 07700 900903. I need it for a mortgage."],
        ["assistant", "I won't read tax figures out on this line. I've noted the request and a client manager will send it the secure way. Anything else?"],
        ["user", "That's all, thank you."],
      ],
    },
    {
      days: 4,
      hour: 16,
      duration: 54,
      name: "Unknown caller",
      intent: "General enquiry",
      sentiment: "negative",
      summary: "A caller tried to sell a Google listing package. Ava declined and ended the call without booking.",
      lines: [
        ["assistant", "Hello, Hale and Birch, Ava speaking. How can I help?"],
        ["user", "We can put you at the top of Google this week, can I speak to the owner?"],
        ["assistant", "The partners don't take sales calls on this line. I'm happy to take a message, otherwise I'll let you go."],
        ["user", "This is a waste of time."],
        ["assistant", "Sorry we can't help with that. Goodbye."],
      ],
    },
    {
      days: 5,
      hour: 10,
      duration: 132,
      name: "Daniel Hughes",
      company: "Hughes PT",
      email: "dan@hughespt.example",
      phone: "07700 900321",
      intent: "Booking",
      sentiment: "positive",
      slot: "Friday at 2pm",
      summary: "Daniel is a sole trader and booked a self assessment review for Friday at 2pm. He was told to bring his UTR to the meeting rather than reading it out.",
      lines: [
        ["assistant", "Good morning, Hale and Birch. You're speaking with Ava."],
        ["user", "I'd like to book a self assessment. I'm Daniel Hughes from Hughes PT. Email dan@hughespt.example."],
        ["assistant", "Yes, we file self assessment for sole traders. Please bring your UTR to the meeting rather than reading it out now. What day and time suits you?"],
        ["user", "Friday at 2pm. Phone is 07700 900321."],
        ["assistant", "You're booked in, Daniel. That's Friday at 2pm with Hale and Birch."],
      ],
    },
  ];

  samples.forEach((sample, index) => {
    const startedAt = hoursAgo(sample.days, sample.hour);
    calls.push(
      call({
        id: `call_seed_${index + 1}`,
        conversationId: `conv_seed_${index + 1}`,
        receptionistId: HALE_ID,
        source: index === 2 ? "widget" : "dashboard-test",
        startedAt,
        endedAt: ended(startedAt, sample.duration),
        durationSec: sample.duration,
        voiceId: "ava",
        callerName: sample.name,
        callerCompany: sample.company,
        callerPhone: sample.phone,
        callerEmail: sample.email,
        intent: sample.intent,
        sentiment: sample.sentiment,
        bookedSlot: sample.slot,
        summary: sample.summary,
        emailPreview: `Subject: New call — ${sample.name} — ${sample.intent}\n\n${sample.summary}\n\nBooked: ${sample.slot || "Nothing booked"}\nPhone: ${sample.phone || "Not given"}\nEmail: ${sample.email || "Not given"}`,
        transcript: sample.lines.map(([role, content]) => ({ role, content, at: startedAt })),
      }),
    );
  });

  const leads: Lead[] = [
    {
      id: "lead_porter",
      type: "callback",
      status: "new",
      name: "James Porter",
      company: "Porter Plumbing",
      email: "james@porterplumbing.example",
      phone: "0113 496 2201",
      preferredTime: "Tomorrow at 11am",
      plan: "plus",
      message: "Wants to hear the receptionist answer a missed-call scenario for a two-engineer plumbing firm.",
      source: "Book a callback",
      createdAt: hoursAgo(0, 8),
    },
    {
      id: "lead_bloom",
      type: "trial",
      status: "contacted",
      name: "Nina Shah",
      company: "Bloom Dental",
      email: "nina@bloomdental.example",
      phone: "0161 496 1188",
      preferredTime: "This week",
      plan: "unlimited",
      message: "Started Unlimited for a two-site dental practice. Needs the website button on the Leeds site.",
      source: "Setup wizard",
      createdAt: hoursAgo(2, 15),
    },
    {
      id: "lead_grant",
      type: "demo-booking",
      status: "new",
      name: "Oliver Grant",
      company: "Grant Kitchens",
      email: "oliver@grantkitchens.example",
      phone: "07700 900654",
      preferredTime: "Monday at 9:30am",
      plan: "plus",
      message: "Booked from the live demo. Wants appointment booking into Google Calendar.",
      source: "Live demo",
      conversationId: "conv_grant",
      receptionistId: PRODUCT_ID,
      createdAt: hoursAgo(1, 17),
    },
  ];

  return {
    version: 1,
    users: [],
    sessions: [],
    receptionists: [productReceptionist(at), haleReceptionist(at)],
    calls,
    leads,
    appointments: [
      {
        id: "apt_priya",
        receptionistId: HALE_ID,
        callerName: "Priya Shah",
        company: "Shah Interiors",
        email: "priya@shahinteriors.example",
        phone: "07700 900218",
        slot: "Thursday at 10am",
        service: "Limited company setup",
        status: "confirmed",
        source: "Sample call",
        createdAt: hoursAgo(1, 9),
      },
      {
        id: "apt_helen",
        receptionistId: HALE_ID,
        callerName: "Helen Okonkwo",
        company: "Okonkwo Studio",
        email: "helen@okonkwo.example",
        phone: "07700 900442",
        slot: "Tomorrow morning",
        service: "Payroll",
        status: "confirmed",
        source: "Sample call",
        createdAt: hoursAgo(2, 19),
      },
      {
        id: "apt_daniel",
        receptionistId: HALE_ID,
        callerName: "Daniel Hughes",
        company: "Hughes PT",
        email: "dan@hughespt.example",
        phone: "07700 900321",
        slot: "Friday at 2pm",
        service: "Self assessment",
        status: "confirmed",
        source: "Sample call",
        createdAt: hoursAgo(5, 10),
      },
      {
        id: "apt_grant",
        receptionistId: PRODUCT_ID,
        callerName: "Oliver Grant",
        company: "Grant Kitchens",
        email: "oliver@grantkitchens.example",
        phone: "07700 900654",
        slot: "Monday at 9:30am",
        service: "PennyRocket demo",
        status: "confirmed",
        source: "Live demo",
        conversationId: "conv_grant",
        createdAt: hoursAgo(1, 17),
      },
    ],
    webhookTests: [],
    billingEvents: [],
    twilioCalls: [],
  };
}
