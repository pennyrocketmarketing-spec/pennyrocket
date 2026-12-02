import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";
import { BRAND } from "@/lib/brand";

export const metadata: Metadata = { title: "Privacy", description: "How PennyRocket handles caller and account data." };

export default function PrivacyPage() {
  return (
    <Legal title="Privacy notice">
      <p>PennyRocket Ltd (the operator of this deployment) provides an AI receptionist for UK businesses. This notice explains what the marketing site and the workspace store.</p>
      <h2 className="text-xl font-extrabold text-navy">What we collect</h2>
      <p>Account details you type in setup or sign-in: name, email, and a PIN or password if the workspace is locked. Business configuration: greeting, FAQs, hours, and the number you want calls forwarded from. Call data: the transcript, a summary, and the caller details the receptionist was asked to capture, such as name, company, phone, email, and a requested time. Sales enquiries from the callback form.</p>
      <h2 className="text-xl font-extrabold text-navy">Why</h2>
      <p>To answer calls, book times, email summaries, and run the trial. The lawful bases are contract (providing the receptionist you asked for) and legitimate interests (securing the service and understanding sales enquiries). We do not sell caller data.</p>
      <h2 className="text-xl font-extrabold text-navy">Where it sits</h2>
      <p>Without Supabase, the workspace is a JSON file on the server, or memory if the disk is read-only. When Supabase is configured, those records are stored in your Supabase Postgres project. Optional processors are only used when you add their keys: OpenAI for reply text, ElevenLabs for neural speech, Twilio for phone calls, and Stripe for subscriptions. Hosting can be in the UK or EU. See the GDPR page for the processor role.</p>
      <h2 className="text-xl font-extrabold text-navy">How long</h2>
      <p>Transcripts and leads stay until you delete them from the workspace or ask us to. Set a retention period that matches your own policy before you go live. Audio recording is off unless a phone provider is connected and you turn it on.</p>
      <h2 className="text-xl font-extrabold text-navy">Your rights</h2>
      <p>You can ask for access, correction, deletion, or a copy of personal data we hold. Callers should be sent to the business they rang as well, because that business decides why the call was taken. Contact {BRAND.privacyEmail}.</p>
    </Legal>
  );
}
