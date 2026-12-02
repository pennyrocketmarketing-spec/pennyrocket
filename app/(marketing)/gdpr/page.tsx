import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "GDPR", description: "UK GDPR roles, retention, and subprocessors for PennyRocket." };

export default function GdprPage() {
  return (
    <Legal title="GDPR and data processing">
      <p>When a business uses PennyRocket to answer its own calls, that business is the controller of the caller data. PennyRocket is the processor. The business decides the greeting, the fields to capture, and how long notes are kept. PennyRocket processes them only to provide the receptionist.</p>
      <h2 className="text-xl font-extrabold text-navy">What the processor does</h2>
      <p>We host the workspace, run the conversation, store transcripts you can read, and send summaries to the address you set. We do not use caller transcripts to advertise other products, and we do not sell them.</p>
      <h2 className="text-xl font-extrabold text-navy">Subprocessors, only if you enable them</h2>
      <p>OpenAI, if <code>OPENAI_API_KEY</code> is set, receives the conversation so it can draft a reply. ElevenLabs, if configured, receives the sentence to be spoken. Twilio receives the phone call if you connect a number. Stripe receives billing details if you turn on subscriptions. Supabase, when configured, stores the workspace in your own Postgres project. Put the hosting region in your own contract before you onboard customers.</p>
      <h2 className="text-xl font-extrabold text-navy">Deletion and requests</h2>
      <p>Delete a lead or cancel an appointment in the dashboard. For a full erasure, delete the rows in Supabase or remove the local JSON file, and ask the operator to confirm. Callers can also ask the business that controls the data. Contact {BRAND.privacyEmail}.</p>
      <p>International transfers only happen if you enable a subprocessor that processes outside the UK. Use UK or EU regions, and the standard contractual clauses from that provider, where that applies.</p>
    </Legal>
  );
}
