"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/format";

const items = [
  { id: "overview", label: "Overview" },
  { id: "live-demo", label: "Live demo" },
  { id: "voices", label: "Voices" },
  { id: "how-it-works", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "pricing", label: "Pricing" },
  { id: "reviews", label: "Reviews" },
  { id: "faq", label: "FAQ" },
];

export function SubNav() {
  const [active, setActive] = useState("overview");

  useEffect(() => {
    const nodes = items
      .map((item) => document.getElementById(item.id))
      .filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target.id) setActive(visible.target.id);
      },
      { rootMargin: "-20% 0px -55% 0px", threshold: [0.15, 0.35, 0.6] },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return (
    <div className="sticky top-[72px] z-30 flex justify-center px-3 py-3">
      <nav className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-white px-2 py-2 shadow-pill ring-1 ring-[#E4ECFF]" aria-label="On this page">
        <a href="#overview" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#1450E0] hover:bg-pale" aria-label="Back to top">
          <ArrowUp size={16} />
        </a>
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={cn(
              "shrink-0 rounded-full px-3 py-2 text-sm font-semibold text-[#24315C]",
              active === item.id && "bg-[#EAF2FF] text-[#1450E0]",
            )}
            aria-current={active === item.id ? "true" : undefined}
          >
            {item.label}
          </a>
        ))}
        <Link href="/dashboard" className="shrink-0 rounded-full px-3 py-2 text-sm font-semibold text-[#24315C] hover:bg-pale">
          Dashboard
        </Link>
        <Link href="/sign-in" className="shrink-0 rounded-full px-3 py-2 text-sm font-semibold text-[#24315C] hover:bg-pale">
          Sign in
        </Link>
        <Link href="/setup" className="btn-primary shrink-0 !px-4 !py-2">
          Try for free
        </Link>
      </nav>
    </div>
  );
}
