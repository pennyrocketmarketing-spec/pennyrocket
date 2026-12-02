"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CallExperience } from "@/components/demo/CallExperience";

function EmbedInner() {
  const params = useSearchParams();
  return (
    <div className="min-h-screen bg-[#F4F7FF] p-3">
      <CallExperience layout="embed" source="widget" receptionistId={params.get("id") || undefined} anchor={false} />
    </div>
  );
}

export default function EmbedPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm">Loading the receptionist…</div>}>
      <EmbedInner />
    </Suspense>
  );
}
