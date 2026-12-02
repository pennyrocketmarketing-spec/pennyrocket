import type { Metadata } from "next";
import { CallExperience } from "@/components/demo/CallExperience";

export const metadata: Metadata = {
  title: "Live demo",
  description: "Talk to the PennyRocket AI receptionist in your browser, or type if you would rather not use a microphone.",
};

export default function DemoPage() {
  return (
    <div className="bg-[#F3F7FF] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">LIVE DEMO</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-extrabold tracking-tight text-navy">Talk to the receptionist. Book a real callback.</h1>
        <p className="mt-3 max-w-2xl text-[#51608A]">
          This is the same engine as the homepage. Ask about plans, GDPR, calendars, or give your name and a time — the booking lands in the dashboard.
        </p>
        <div className="mt-8">
          <CallExperience layout="showcase" source="marketing-demo" anchor={false} />
        </div>
      </div>
    </div>
  );
}
