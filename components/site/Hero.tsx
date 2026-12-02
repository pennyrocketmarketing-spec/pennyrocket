"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Check, Clock3, Phone, ShieldCheck, Sparkles } from "lucide-react";

const checks = [
  "Answers real questions and takes a clear message",
  "Books appointments and routes the call to the right person",
  "Emails you a summary the moment the call ends",
  "Cancel online whenever you like",
];

const badges = [
  { icon: Clock3, title: "Under 60 seconds", text: "to set up" },
  { icon: Phone, title: "24/7 answering", text: "or out of hours only" },
  { icon: ShieldCheck, title: "UK GDPR", text: "you choose what is stored" },
  { icon: BadgeCheck, title: "Cancel any time", text: "no minimum term" },
];

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [value, setValue] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      observer.disconnect();
      const started = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - started) / 1100);
        const eased = 1 - (1 - progress) ** 3;
        setValue(Math.round(to * eased));
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [to]);
  return <span ref={ref}>{value}{suffix}</span>;
}

export function Hero() {
  return (
    <section id="overview" className="px-4 pb-4 pt-2 sm:px-6">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[32px] bg-gradient-to-br from-[#F7FAFF] via-[#EAF2FF] to-[#DCE8FF] px-6 py-10 sm:px-12 sm:py-14 lg:px-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="text-xs font-bold tracking-[0.18em] text-[#1450E0]">AI RECEPTIONIST FOR UK BUSINESSES</p>
            <h1 className="mt-4 max-w-xl text-4xl font-extrabold leading-[1.05] tracking-tight text-[#00164D] sm:text-6xl">
              Never miss a customer, even when you&apos;re closed.
            </h1>
            <ul className="mt-6 space-y-3">
              {checks.map((item) => (
                <li key={item} className="flex items-start gap-3 text-sm font-medium text-[#24315C] sm:text-base">
                  <Check className="mt-0.5 shrink-0 text-[#1450E0]" size={18} />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/setup" className="btn-primary">Try for free</Link>
              <a href="#live-demo" className="btn-secondary">Try live demo</a>
            </div>
            <p className="mt-5 text-sm text-[#33406B]">
              <span className="mr-2 text-[#F5B400]">★★★★★</span>
              Five voices · first month free · no contract
            </p>
          </div>
          <div className="relative mx-auto h-[420px] w-full max-w-md">
            <div className="absolute right-6 top-8 h-72 w-72 rounded-full bg-[radial-gradient(circle_at_30%_30%,#C4B5FD,#7C5CFF_45%,#1450E0)] shadow-[0_30px_60px_rgba(92,70,255,0.25)]" />
            <div className="absolute right-[4.5rem] top-[7.5rem] grid h-28 w-28 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/30">
              <Phone size={42} />
            </div>
            <Sparkles className="absolute right-10 top-12 text-white" size={18} />
            <div className="float-slow absolute right-2 top-3 z-10 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#12805C] shadow-card">
              <span className="mr-1 inline-block h-2 w-2 rounded-full bg-[#12B76A]" /> Incoming call
            </div>
            <div className="float-slow absolute left-0 top-24 max-w-[230px] rounded-2xl bg-[#F3E8FF] px-4 py-3 text-sm font-medium text-[#3B2170] shadow-card" style={{ animationDelay: "0.4s" }}>
              Hello, you&apos;ve reached PennyRocket. How can I help?
            </div>
            <div className="float-slow absolute bottom-24 right-0 max-w-[210px] rounded-2xl bg-white px-4 py-3 text-sm text-[#24315C] shadow-card" style={{ animationDelay: "0.8s" }}>
              I&apos;d like to book a callback, please.
            </div>
            <div className="float-slow absolute bottom-6 left-6 max-w-[240px] rounded-2xl bg-[#6D4AFF] px-4 py-3 text-sm font-medium text-white shadow-card" style={{ animationDelay: "1.1s" }}>
              Happy to help. What time works for you?
            </div>
            <div className="absolute left-2 top-3 z-10 rounded-full bg-white px-3 py-1 text-[11px] font-bold text-[#00164D] shadow-card ring-1 ring-white">
              UK & EU hosting
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-4">
        {badges.map((badge) => (
          <div key={badge.title} className="flex items-center gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#EAF2FF] text-[#1450E0]">
              <badge.icon size={22} />
            </span>
            <span>
              <span className="block text-sm font-bold text-navy">{badge.title}</span>
              <span className="block text-xs text-mute">{badge.text}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="mx-auto mt-8 grid max-w-5xl grid-cols-2 gap-4 md:grid-cols-4">
        {[
          [60, "s", "to go live"],
          [24, "/7", "hours answered"],
          [5, "", "natural voices"],
          [1, " month", "free on every plan"],
        ].map(([to, suffix, label]) => (
          <div key={String(label)} className="rounded-3xl bg-[#F7F9FF] px-4 py-5 text-center">
            <p className="text-3xl font-extrabold tracking-tight text-[#00164D]">
              <CountUp to={Number(to)} suffix={String(suffix)} />
            </p>
            <p className="mt-1 text-sm text-mute">{label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
