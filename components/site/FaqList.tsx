"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { MARKETING_FAQS } from "@/lib/faq";
import { cn } from "@/lib/format";

export function FaqList() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <h2 className="text-center text-4xl font-extrabold tracking-tight text-navy">Questions owners ask before they switch</h2>
        <div className="mt-8 divide-y divide-[#E4ECFF] rounded-[28px] bg-white px-5 shadow-card ring-1 ring-[#E7EEF9]">
          {MARKETING_FAQS.map((item, index) => {
            const expanded = open === index;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-base font-bold text-navy"
                  aria-expanded={expanded}
                  onClick={() => setOpen(expanded ? -1 : index)}
                >
                  {item.q}
                  <ChevronDown className={cn("shrink-0 transition", expanded && "rotate-180")} size={18} />
                </button>
                <div className={cn("grid transition-[grid-template-rows]", expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}>
                  <div className="overflow-hidden">
                    <p className="pb-4 text-sm leading-6 text-[#51608A]">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
