"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/format";
import { VOICES } from "@/lib/voices";
import { speakText, stopSpeaking } from "@/components/demo/speech";

export function Voices() {
  const [active, setActive] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const token = useRef(0);

  useEffect(() => () => stopSpeaking(), []);

  async function play(id: string) {
    if (active === id) {
      token.current += 1;
      stopSpeaking();
      setActive(null);
      setProgress(0);
      return;
    }
    const voice = VOICES.find((item) => item.id === id);
    if (!voice) return;
    const mine = ++token.current;
    setActive(id);
    setProgress(0.08);
    const started = performance.now();
    await speakText(voice.sample, id, (value) => {
      if (token.current === mine) setProgress(value);
    });
    if (token.current !== mine) return;
    if (performance.now() - started < 500) {
      const duration = voice.seconds * 1000;
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const tick = (now: number) => {
          if (token.current !== mine) {
            resolve();
            return;
          }
          const ratio = Math.min(1, (now - start) / duration);
          setProgress(ratio);
          if (ratio < 1) requestAnimationFrame(tick);
          else resolve();
        };
        requestAnimationFrame(tick);
      });
    }
    if (token.current !== mine) return;
    setActive(null);
    setProgress(1);
  }

  const current = VOICES.find((voice) => voice.id === active);

  return (
    <section id="voices" className="px-4 py-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="grid items-center gap-8 rounded-[32px] bg-[#F3F7FF] p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">VOICES</p>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight text-navy">A voice for any brand</h2>
            <p className="mt-4 max-w-md text-base leading-7 text-[#51608A]">
              Five receptionist personas, from a bright British greeting to a calmer international English voice. Press play — the sample is spoken in your browser.
            </p>
          </div>
          <div className="relative h-64 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1450E0] via-[#6D4AFF] to-[#00164D]">
            <svg viewBox="0 0 360 240" className="h-full w-full" role="img" aria-label="Illustration of a receptionist wearing a headset">
              <circle cx="248" cy="126" r="86" fill="#EAF2FF" />
              <path d="M196 168c8 36 96 36 104 0v28H196z" fill="#1450E0" />
              <circle cx="248" cy="108" r="34" fill="#F6D2B5" />
              <path d="M214 104c6-32 62-34 70-2-8 10-18 14-35 14s-28-4-35-12z" fill="#24180F" />
              <path d="M214 112c-10 8-12 22-4 28" fill="none" stroke="#24180F" strokeWidth="4" strokeLinecap="round" />
              <path d="M282 112c10 8 12 22 4 28" fill="none" stroke="#24180F" strokeWidth="4" strokeLinecap="round" />
              <path d="M210 128h76" stroke="#9DB7FF" strokeWidth="3" />
              <rect x="36" y="146" width="132" height="52" rx="18" fill="white" />
              <text x="52" y="178" fill="#00164D" fontSize="16" fontFamily="sans-serif">Good morning.</text>
            </svg>
          </div>
        </div>

        <div className="relative z-10 mt-8 overflow-hidden rounded-[32px] bg-[#07133F] px-5 py-8 text-white shadow-card sm:px-10">
          <div className="grid items-center gap-8 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="grid place-items-center">
              <div className="relative grid h-52 w-52 place-items-center">
                <span className="absolute inset-0 rounded-full border border-[#7CA4FF]/40" />
                <span className="absolute inset-6 rounded-full border border-[#7CA4FF]/50" />
                <span className="absolute inset-12 rounded-full border border-[#9DB7FF]/70" />
                <span className="h-16 w-16 rounded-full bg-[#1450E0]" />
              </div>
            </div>
            <div>
              <h3 className="text-3xl font-extrabold tracking-tight">Hear them before you choose</h3>
              <p className="mt-2 text-sm text-white/70">Pick a voice in setup. The same persona answers the live demo.</p>
              <ul className="mt-5 space-y-2">
                {VOICES.map((voice) => (
                  <li key={voice.id} className="flex items-center gap-3 rounded-2xl bg-white/5 px-3 py-2">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{voice.name}</p>
                      <p className="truncate text-xs text-white/65">{voice.description} · {voice.detail}</p>
                    </div>
                    <span className="text-xs text-white/60">{voice.seconds} sec</span>
                    <button
                      type="button"
                      className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#1450E0]"
                      aria-label={active === voice.id ? `Pause ${voice.name}` : `Play ${voice.name}`}
                      onClick={() => void play(voice.id)}
                    >
                      {active === voice.id ? <Pause size={16} /> : <Play size={16} />}
                    </button>
                    <button
                      type="button"
                      className="hidden rounded-full bg-white/10 px-3 py-1 text-xs font-semibold sm:inline"
                      onClick={() => {
                        window.dispatchEvent(new CustomEvent("pennyrocket:voice", { detail: voice.id }));
                        document.getElementById("live-demo")?.scrollIntoView({ behavior: "smooth" });
                      }}
                    >
                      Use in demo
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="mt-6 flex items-center gap-3 rounded-full bg-white px-4 py-3 text-[#00164D]">
            <button type="button" className="grid h-9 w-9 place-items-center rounded-full bg-[#1450E0] text-white" onClick={() => current ? void play(current.id) : void play("ava")} aria-label="Play sample">
              {active ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <div className="min-w-0 flex-1">
              <div className="h-1.5 overflow-hidden rounded-full bg-[#E4ECFF]">
                <div className="h-full bg-[#1450E0]" style={{ width: `${Math.round(progress * 100)}%` }} />
              </div>
            </div>
            <span className={cn("text-xs font-semibold text-mute", !current && "invisible")}>{current?.name}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
