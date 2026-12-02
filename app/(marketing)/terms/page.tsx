import type { Metadata } from "next";
import { Legal } from "@/components/site/Legal";

export const metadata: Metadata = { title: "Terms", description: "Terms for using the PennyRocket AI receptionist." };

export default function TermsPage() {
  return (
    <Legal title="Terms of use">
      <p>These terms cover the PennyRocket receptionist, the website, and the dashboard. By starting a trial you agree to them. They are governed by the laws of England and Wales.</p>
      <h2 className="text-xl font-extrabold text-navy">The service</h2>
      <p>PennyRocket answers calls from the notes you provide, takes messages, and on Plus and Unlimited can save appointment requests. It is an assistant, not a substitute for professional advice. You are responsible for the greeting, FAQs, and policies you enter, and for telling callers when a call is recorded.</p>
      <h2 className="text-xl font-extrabold text-navy">Trial, price, and cancellation</h2>
      <p>Lite is £39 a month for 30 calls, then £0.49. Plus is £69 for 100 calls, then £0.39. Unlimited is £99 with no call cap. Prices exclude VAT. The first month is free and there is no minimum term. Cancel in the dashboard before the trial ends and you will not be billed. If Stripe is not connected, no card is taken and the trial is recorded locally.</p>
      <h2 className="text-xl font-extrabold text-navy">Fair use</h2>
      <p>Do not use the receptionist to break the law, to mislead callers about who they are speaking to, or to collect card numbers and passwords. We can suspend a workspace that does.</p>
      <h2 className="text-xl font-extrabold text-navy">Liability</h2>
      <p>The receptionist can misunderstand a caller. Keep a person available for anything urgent, medical, or legal. We do not accept liability for lost profits or missed bookings except where the law does not allow that limit. Nothing in these terms limits liability for death, personal injury, or fraud.</p>
    </Legal>
  );
}
