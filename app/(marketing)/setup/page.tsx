import type { Metadata } from "next";
import { Suspense } from "react";
import { Wizard } from "@/components/setup/Wizard";

export const metadata: Metadata = {
  title: "Set up your AI receptionist",
  description: "Choose a plan, teach PennyRocket your business, and go live in seven steps. The first month is free.",
};

export default function SetupPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-mute">Loading setup…</div>}>
      <Wizard />
    </Suspense>
  );
}
