import { getVoice, type VoicePersona } from "@/lib/voices";
import type { Pronunciation } from "@/lib/types";

function femaleHint(name: string) {
  return ["female", "fiona", "sara", "serena", "kate", "moira", "samantha", "victoria", "libby", "sonia", "karen", "tessa"].some((hint) =>
    name.includes(hint),
  );
}

function maleHint(name: string) {
  return ["male", "daniel", "rishi", "arthur", "alex", "oliver", "thomas", "ryan", "fred"].some((hint) => name.includes(hint));
}

export function pickVoice(persona: VoicePersona) {
  if (typeof window === "undefined" || !window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices();
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const name = voice.name.toLowerCase();
    let score = 0;
    if (voice.lang.toLowerCase().startsWith(persona.lang.toLowerCase())) score += 5;
    if (persona.preferNames.some((hint) => name.includes(hint.toLowerCase()))) score += 4;
    if (persona.gender === "female" && femaleHint(name)) score += 3;
    if (persona.gender === "male" && maleHint(name)) score += 3;
    if (persona.gender === "female" && maleHint(name)) score -= 2;
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }
  return best;
}

export function applyPronunciation(text: string, rules: Pronunciation[] = []) {
  let next = text.replace(/PennyRocket/gi, "Penny Rocket");
  const sorted = [...rules].sort((a, b) => b.word.length - a.word.length);
  for (const rule of sorted) {
    if (!rule.word.trim() || !rule.say.trim()) continue;
    const pattern = new RegExp(rule.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
    next = next.replace(pattern, rule.say);
  }
  return next;
}

export function stopSpeaking() {
  if (typeof window === "undefined") return;
  window.speechSynthesis?.cancel();
}

export function browserSpeak(text: string, voiceId: string, onProgress?: (value: number) => void) {
  return new Promise<void>((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      resolve();
      return;
    }
    window.speechSynthesis.cancel();
    const persona = getVoice(voiceId);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = persona.lang;
    utterance.pitch = persona.pitch;
    utterance.rate = persona.rate;
    const voice = pickVoice(persona);
    if (voice) utterance.voice = voice;
    const started = performance.now();
    const expected = Math.max(1800, (text.split(/\s+/).length / (2.4 * persona.rate)) * 1000);
    const timer = window.setInterval(() => {
      onProgress?.(Math.min(0.95, (performance.now() - started) / expected));
    }, 120);
    utterance.onboundary = (event) => {
      if (text.length) onProgress?.(Math.min(0.98, event.charIndex / text.length));
    };
    const finish = () => {
      window.clearInterval(timer);
      onProgress?.(1);
      resolve();
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    window.speechSynthesis.speak(utterance);
  });
}

async function playUrl(url: string) {
  await new Promise<void>((resolve, reject) => {
    const audio = new Audio(url);
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error("audio"));
    void audio.play().catch(reject);
  });
}

export async function speakText(text: string, voiceId: string, onProgress?: (value: number) => void) {
  onProgress?.(0.05);
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId }),
    });
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("audio")) {
      const url = URL.createObjectURL(await response.blob());
      onProgress?.(0.35);
      try {
        await playUrl(url);
      } finally {
        URL.revokeObjectURL(url);
      }
      onProgress?.(1);
      return;
    }
  } catch {
    // The browser voice still speaks.
  }
  await browserSpeak(text, voiceId, onProgress);
}

export function tone(key: string) {
  const map: Record<string, [number, number]> = {
    "1": [697, 1209],
    "2": [697, 1336],
    "3": [697, 1477],
    "4": [770, 1209],
    "5": [770, 1336],
    "6": [770, 1477],
    "7": [852, 1209],
    "8": [852, 1336],
    "9": [852, 1477],
    "*": [941, 1209],
    "0": [941, 1336],
    "#": [941, 1477],
  };
  const pair = map[key];
  if (!pair || typeof window === "undefined") return;
  const context = new AudioContext();
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.05, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.16);
  gain.connect(context.destination);
  for (const frequency of pair) {
    const oscillator = context.createOscillator();
    oscillator.frequency.value = frequency;
    oscillator.connect(gain);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.16);
  }
  window.setTimeout(() => void context.close(), 300);
}

export function hasRecognition() {
  if (typeof window === "undefined") return false;
  const candidate = window as Window & { webkitSpeechRecognition?: unknown; SpeechRecognition?: unknown };
  return Boolean(candidate.SpeechRecognition || candidate.webkitSpeechRecognition);
}
