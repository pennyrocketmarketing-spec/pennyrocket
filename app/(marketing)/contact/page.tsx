import type { Metadata } from "next";
import { CallbackForm } from "@/components/site/CallbackForm";
import { BRAND, telHref } from "@/lib/brand";

export const metadata: Metadata = {
  title: "Contact",
  description: "Book a PennyRocket callback or talk to the team about an AI receptionist for your business.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">CONTACT</p>
        <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">Book a callback</h1>
        <p className="mt-4 text-[#51608A]">Tell us the business and a time. You can also try the receptionist yourself before anyone rings.</p>
        <div className="mt-6 space-y-2 text-sm font-semibold">
          <a className="block text-[#1450E0]" href={telHref(BRAND.sales)}>Sales {BRAND.sales}</a>
          <a className="block text-[#1450E0]" href={telHref(BRAND.support)}>Support {BRAND.support}</a>
          <a className="block text-[#1450E0]" href={`mailto:${BRAND.email}`}>{BRAND.email}</a>
        </div>
      </div>
      <div className="rounded-[28px] bg-white p-6 shadow-card ring-1 ring-[#E7EEF9]">
        <CallbackForm source="Contact page" />
      </div>
    </div>
  );
}
