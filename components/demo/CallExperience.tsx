"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Mic, MicOff, Phone, PhoneOff, Volume2, VolumeX } from "lucide-react";
import { BRAND, telHref } from "@/lib/brand";
import { cn, formatClock } from "@/lib/format";
import type { CallRecord, ChatTurn, EngineState, PublicProfile } from "@/lib/types";
import { VOICES } from "@/lib/voices";
import { applyPronunciation, hasRecognition, speakText, stopSpeaking, tone } from "./speech";

type Phase = "idle" | "connecting" | "live" | "summary";
type Layout = "showcase" | "studio" | "embed";

type Recognition = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function bars(active: boolean) {
  return (
    <div className="flex h-28 items-center gap-1" aria-hidden="true">
      {Array.from({ length: 7 }).map((_, index) => (
        <span
          key={index}
          className={cn("w-1.5 rounded-full bg-white/80", active ? "wave-bar" : "h-3")}
          style={active ? { height: `${18 + ((index * 17) % 48)}px`, animationDelay: `${index * 0.08}s` } : undefined}
        />
      ))}
    </div>
  );
}

export function CallExperience({
  layout = "showcase",
  source = "marketing-demo",
  receptionistId,
  anchor = layout === "showcase",
}: {
  layout?: Layout;
  source?: CallRecord["source"];
  receptionistId?: string;
  anchor?: boolean;
}) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [interim, setInterim] = useState("");
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const [keypad, setKeypad] = useState(false);
  const [digits, setDigits] = useState("");
  const [voiceId, setVoiceId] = useState("ava");
  const [elapsed, setElapsed] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [captured, setCaptured] = useState<EngineState["captured"]>({});
  const [summary, setSummary] = useState<CallRecord | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [previewTime, setPreviewTime] = useState(2);
  const conversationId = useRef("");
  const startedAt = useRef(0);
  const phaseRef = useRef<Phase>("idle");
  const recognitionRef = useRef<Recognition | null>(null);
  const busy = useRef(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    const id = receptionistId || new URLSearchParams(window.location.search).get("receptionist") || "";
    const voice = new URLSearchParams(window.location.search).get("voice");
    if (voice) setVoiceId(voice);
    fetch(`/api/receptionist/public${id ? `?id=${encodeURIComponent(id)}` : ""}`)
      .then((response) => response.json())
      .then((data: { profile?: PublicProfile }) => {
        if (data.profile) {
          setProfile(data.profile);
          if (!voice) setVoiceId(data.profile.voiceId);
          setSuggestions([
            "What can you help with?",
            "I'd like to book a time",
            data.profile.kind === "product" ? "What plans do you offer?" : "What are your hours?",
          ]);
        }
      })
      .catch(() => setError("The receptionist could not be loaded."));
  }, [receptionistId]);

  useEffect(() => {
    const onVoice = (event: Event) => {
      const id = (event as CustomEvent<string>).detail;
      if (id) setVoiceId(id);
    };
    window.addEventListener("pennyrocket:voice", onVoice);
    return () => window.removeEventListener("pennyrocket:voice", onVoice);
  }, []);

  useEffect(() => {
    if (phase !== "live") return;
    const timer = window.setInterval(() => setElapsed(Math.round((Date.now() - startedAt.current) / 1000)), 500);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase !== "idle") return;
    const timer = window.setInterval(() => setPreviewTime((value) => (value >= 12 ? 0 : value + 1)), 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [messages, interim, thinking]);

  useEffect(() => () => {
    stopSpeaking();
    recognitionRef.current?.abort();
  }, []);

  function stopMic() {
    recognitionRef.current?.abort();
    recognitionRef.current = null;
    setListening(false);
    setInterim("");
  }

  function listen() {
    if (muted || phaseRef.current !== "live") return;
    const host = window as Window & { webkitSpeechRecognition?: new () => Recognition; SpeechRecognition?: new () => Recognition };
    const Ctor = host.SpeechRecognition || host.webkitSpeechRecognition;
    if (!Ctor) {
      setNote("This browser has no speech recognition. Type your side of the call — the receptionist still answers out loud.");
      return;
    }
    stopMic();
    const recognition = new Ctor();
    recognition.lang = "en-GB";
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.onresult = (event) => {
      let finalText = "";
      let partial = "";
      for (let index = 0; index < event.results.length; index += 1) {
        const piece = event.results[index][0].transcript;
        if (event.results[index].isFinal) finalText += piece;
        else partial += piece;
      }
      setInterim(partial);
      if (finalText.trim()) {
        setInterim("");
        void sendText(finalText.trim());
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      if (event.error === "not-allowed") {
        setNote("Microphone permission was blocked. Type instead — every feature still works.");
      }
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    try {
      recognition.start();
      setListening(true);
      setNote("");
    } catch {
      setNote("The microphone could not start. Type your side of the call below.");
    }
  }

  async function sendText(text: string, seed?: ChatTurn[]) {
    if (!profile || busy.current || !text.trim()) return;
    busy.current = true;
    stopMic();
    stopSpeaking();
    const history = [...(seed || messages), { role: "user" as const, content: text.trim(), at: new Date().toISOString() }];
    setMessages(history);
    setThinking(true);
    setError("");
    try {
      const response = await fetch("/api/demo/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          conversationId: conversationId.current,
          receptionistId: profile.id,
          voiceId,
        }),
      });
      const data = (await response.json()) as {
        reply?: string;
        suggestions?: string[];
        state?: EngineState;
        conversationId?: string;
        error?: string;
      };
      if (!response.ok || !data.reply) throw new Error(data.error || "The receptionist did not answer.");
      if (data.conversationId) conversationId.current = data.conversationId;
      const next = [...history, { role: "assistant" as const, content: data.reply, at: new Date().toISOString() }];
      if (phaseRef.current === "summary") return;
      setMessages(next);
      setSuggestions(data.suggestions || []);
      if (data.state?.captured) setCaptured(data.state.captured);
      setThinking(false);
      busy.current = false;
      if (speakerOn && phaseRef.current === "live") {
        await speakText(applyPronunciation(data.reply, profile.pronunciations), voiceId);
      }
      if (phaseRef.current === "live" && !muted) listen();
    } catch (reason) {
      setThinking(false);
      busy.current = false;
      setError(reason instanceof Error ? reason.message : "The call hit a problem.");
    }
  }

  async function startCall(queued?: string) {
    if (!profile) return;
    conversationId.current = crypto.randomUUID();
    startedAt.current = Date.now();
    setElapsed(0);
    setSummary(null);
    setCaptured({});
    setDigits("");
    setPhase("connecting");
    phaseRef.current = "connecting";
    window.setTimeout(() => {
      const greeting = profile.greeting;
      const seed: ChatTurn[] = [{ role: "assistant", content: greeting, at: new Date().toISOString() }];
      setMessages(seed);
      setPhase("live");
      phaseRef.current = "live";
      if (queued) {
        void sendText(queued, seed);
        return;
      }
      if (speakerOn) {
        void speakText(applyPronunciation(greeting, profile.pronunciations), voiceId).then(() => {
          if (phaseRef.current === "live" && !muted) listen();
        });
      } else if (!muted) {
        listen();
      }
    }, 650);
  }

  async function endCall() {
    phaseRef.current = "summary";
    setPhase("summary");
    stopMic();
    stopSpeaking();
    setListening(false);
    const durationSec = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    const response = await fetch("/api/calls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: conversationId.current,
        receptionistId: profile?.id,
        messages,
        voiceId,
        durationSec,
        startedAt: new Date(startedAt.current).toISOString(),
        source,
      }),
    });
    const data = (await response.json()) as { call?: CallRecord; error?: string };
    if (!response.ok || !data.call) {
      setError(data.error || "The summary could not be saved.");
      return;
    }
    setSummary(data.call);
  }

  const activeVoice = VOICES.find((voice) => voice.id === voiceId) || VOICES[0];
  const live = phase === "live" || phase === "connecting";
  const shell = layout === "showcase";

  const phone = (
    <div className={cn("relative mx-auto w-[270px] shrink-0", layout === "embed" && "w-[230px]")}>
      <div className="rounded-[40px] border-[10px] border-[#F4F7FB] bg-[#0B3CC8] shadow-[0_30px_60px_rgba(0,22,77,0.28)]">
        <div className={cn("relative flex flex-col overflow-hidden rounded-[30px] bg-gradient-to-b from-[#2E6BFF] to-[#0A2F8A] px-4 pb-4 pt-6 text-white", layout === "embed" ? "h-[430px]" : "h-[520px]")}>
          <p className="text-center text-sm font-semibold tabular-nums" aria-hidden={phase === "idle"}>
            {phase === "idle" ? formatClock(previewTime) : formatClock(elapsed)}
          </p>
          <p className="mt-5 text-center text-3xl font-semibold tracking-tight">{activeVoice.name}</p>
          <p className="text-center text-sm text-white/75">{profile?.receptionistName ? "AI Receptionist" : "AI Receptionist"}</p>
          <div className="relative mt-6 grid flex-1 place-items-center">
            <span className="ring-pulse absolute h-28 w-28 rounded-full border border-white/40" />
            <span className="ring-pulse absolute h-44 w-44 rounded-full border border-white/25" style={{ animationDelay: "0.6s" }} />
            <span className="absolute h-56 w-56 rounded-full border border-white/15" />
            <div className="absolute inset-y-8 left-0">{bars(live || phase === "idle")}</div>
            <div className="absolute inset-y-8 right-0">{bars(live || phase === "idle")}</div>
          </div>
          {live ? (
            <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
              <button type="button" className="grid place-items-center gap-1" onClick={() => { setMuted((value) => !value); stopMic(); }} aria-pressed={muted}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15">{muted ? <MicOff size={16} /> : <Mic size={16} />}</span>
                {muted ? "Unmute" : "Mute"}
              </button>
              <button type="button" className="grid place-items-center gap-1" onClick={() => setKeypad((value) => !value)} aria-pressed={keypad}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-xs tracking-widest">123</span>
                Keypad
              </button>
              <button type="button" className="grid place-items-center gap-1" onClick={() => { setSpeakerOn((value) => !value); if (speakerOn) stopSpeaking(); }} aria-pressed={!speakerOn}>
                <span className="grid h-11 w-11 place-items-center rounded-full bg-white/15">{speakerOn ? <Volume2 size={16} /> : <VolumeX size={16} />}</span>
                Speaker
              </button>
              <button type="button" className="col-span-3 mx-auto mt-1 grid h-12 w-12 place-items-center rounded-full bg-[#E23B3B]" onClick={() => void endCall()} aria-label="End call">
                <PhoneOff size={18} />
              </button>
            </div>
          ) : (
            <p className="pb-2 text-center text-xs text-white/70">{phase === "summary" ? "Call ended" : "Preview"}</p>
          )}
          {keypad && live ? (
            <div className="absolute inset-x-3 bottom-3 rounded-3xl bg-[#071033]/90 p-3">
              <p className="mb-2 text-center text-lg tracking-[0.3em]">{digits || " "}</p>
              <div className="grid grid-cols-3 gap-2">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="rounded-full bg-white/10 py-2 text-sm font-semibold"
                    onClick={() => {
                      tone(key);
                      setDigits((value) => (value + key).slice(0, 16));
                    }}
                  >
                    {key}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="btn-white mt-2 w-full !py-2"
                onClick={() => {
                  if (digits) void sendText(`Keypad entry ${digits}`);
                  setDigits("");
                  setKeypad(false);
                }}
              >
                Send tones
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );

  const console = (
    <div className={cn("flex min-h-[420px] flex-col", shell ? "text-white" : "text-navy")}>
      {phase === "idle" && shell ? (
        <div>
          <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-[0.14em]">Live demo</span>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Hear our AI receptionist in action</h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-white/85">
            Connect instantly — talk from the browser, or type if you would rather not use a microphone. It&apos;s free, and you&apos;re speaking to the real receptionist. Ask about plans, languages, calendars, GDPR, or book a demo callback.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {VOICES.map((voice) => (
              <button
                key={voice.id}
                type="button"
                onClick={() => setVoiceId(voice.id)}
                className={cn("rounded-full px-3 py-1 text-xs font-semibold", voice.id === voiceId ? "bg-white text-[#1450E0]" : "bg-white/15")}
              >
                {voice.name}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button type="button" className="btn-white" onClick={() => void startCall()} disabled={!profile}>
              Talk to the AI
            </button>
            <a href={telHref(BRAND.demo)} className="text-sm font-semibold">
              or call <span className="underline">{BRAND.demo}</span>
            </a>
          </div>
          <p className="mt-4 max-w-xl text-xs leading-5 text-white/70">
            We use AI to summarise this call. Your details are used to book the callback, not for unrelated marketing.{" "}
            <Link href="/privacy" className="underline">Privacy notice</Link>.
          </p>
        </div>
      ) : null}

      {phase === "idle" && !shell ? (
        <div className="flex h-full flex-col justify-center">
          <p className="text-xs font-bold tracking-[0.16em] text-[#1450E0]">READY</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight">{profile?.businessName || "PennyRocket"}</h2>
          <p className="mt-3 text-sm leading-6 text-mute">
            {profile?.greeting || "Start a call to talk to the receptionist, or type if you don't want to use a microphone."}
          </p>
          <button type="button" className="btn-primary mt-5 w-fit" onClick={() => void startCall()} disabled={!profile}>
            <Phone size={16} /> Talk to the AI
          </button>
        </div>
      ) : null}

      {phase !== "idle" && phase !== "summary" ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className={cn("text-xs font-bold uppercase tracking-[0.14em]", shell ? "text-white/70" : "text-[#1450E0]")}>
                {listening ? "Listening" : thinking ? "Thinking" : phase === "connecting" ? "Connecting" : "On the call"}
              </p>
              <h2 className="text-2xl font-extrabold tracking-tight">Live call</h2>
            </div>
            <label className="text-xs font-semibold">
              Voice
              <select className="ml-2 rounded-full bg-white px-3 py-1 text-sm text-navy" value={voiceId} onChange={(event) => setVoiceId(event.target.value)}>
                {VOICES.map((voice) => (
                  <option key={voice.id} value={voice.id}>{voice.name}</option>
                ))}
              </select>
            </label>
          </div>
          <div ref={scroller} className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            {messages.map((message, index) => (
              <p key={`${message.role}-${index}`} className={cn("max-w-[95%] rounded-2xl px-3 py-2 text-sm leading-6", message.role === "assistant" ? "bg-white text-navy" : shell ? "ml-auto bg-white/15" : "ml-auto bg-[#EAF2FF]")}>
                {message.content}
              </p>
            ))}
            {interim ? <p className="text-sm italic text-white/80">{interim}</p> : null}
            {thinking ? <p className="text-sm text-white/80">One moment…</p> : null}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {suggestions.slice(0, 4).map((suggestion) => (
              <button key={suggestion} type="button" className={cn("rounded-full px-3 py-1 text-xs font-semibold", shell ? "bg-white/15" : "bg-pale text-[#1450E0]")} onClick={() => void sendText(suggestion)}>
                {suggestion}
              </button>
            ))}
          </div>
          {(captured.name || captured.slot || captured.email || captured.phone) && (
            <p className={cn("mt-3 text-xs", shell ? "text-white/75" : "text-mute")}>
              Captured: {[captured.name, captured.company, captured.phone || captured.email, captured.slot].filter(Boolean).join(" · ")}
            </p>
          )}
          <form
            className="mt-3 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft;
              setDraft("");
              if (phase === "connecting") return;
              if (phase !== "live") void startCall(text);
              else void sendText(text);
            }}
          >
            <input
              className="field !rounded-full"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={hasRecognition() ? "Or type your side of the call" : "Type your side of the call"}
              aria-label="Message the receptionist"
            />
            <button className={shell ? "btn-white" : "btn-primary"} type="submit" disabled={thinking || !draft.trim()}>
              Send
            </button>
          </form>
          {note ? <p className="mt-2 text-xs text-white/80">{note}</p> : null}
        </>
      ) : null}

      {phase === "summary" && summary ? (
        <div className={cn("rounded-[24px] p-5", shell ? "bg-white text-navy" : "bg-white ring-1 ring-[#E4ECFF]")}>
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-extrabold">Call summary</h3>
            <span className="rounded-full bg-pale px-3 py-1 text-xs font-bold capitalize text-[#1450E0]">{summary.sentiment}</span>
          </div>
          <p className="mt-3 text-sm leading-6">{summary.summary}</p>
          <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
            {[
              ["Caller", summary.callerName || "Not given"],
              ["Company", summary.callerCompany || "Not given"],
              ["Phone", summary.callerPhone || "Not given"],
              ["Email", summary.callerEmail || "Not given"],
              ["Intent", summary.intent],
              ["Booked", summary.bookedSlot || "Nothing booked"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs font-bold uppercase tracking-wide text-mute">{label}</dt>
                <dd className="font-semibold">{value}</dd>
              </div>
            ))}
          </dl>
          <details className="mt-4">
            <summary className="cursor-pointer text-sm font-bold">Email that would be sent</summary>
            <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-2xl bg-mist p-3 text-xs leading-5">{summary.emailPreview}</pre>
          </details>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => { setPhase("idle"); setSummary(null); }}>
              Call again
            </button>
            <Link href="/dashboard/calls" className="btn-secondary">View in dashboard</Link>
          </div>
        </div>
      ) : null}
      {phase === "summary" && !summary ? <p className="text-sm">Saving the summary…</p> : null}
      {error ? <p className="mt-3 text-sm font-semibold text-[#FFE1E1]">{shell && phase !== "summary" ? error : ""}</p> : null}
      {error && !shell ? <p className="mt-3 text-sm font-semibold text-[#B42318]">{error}</p> : null}
    </div>
  );

  if (layout === "showcase") {
    return (
      <section id={anchor ? "live-demo" : undefined} className="overflow-hidden rounded-[32px] bg-[#1450E0] text-white shadow-[0_30px_80px_rgba(20,80,224,0.25)]">
        <div className="grid items-center gap-10 px-5 py-10 sm:px-10 lg:grid-cols-[280px_1fr] lg:px-14 lg:py-14">
          {phone}
          {console}
        </div>
      </section>
    );
  }

  return (
    <div className={cn("grid items-start gap-6", layout === "studio" && "lg:grid-cols-[280px_1fr]")}>
      {phone}
      <div className="rounded-[28px] bg-white p-5 ring-1 ring-[#E4ECFF]">{console}</div>
    </div>
  );
}
