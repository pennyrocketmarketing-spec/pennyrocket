import { clipForText, getVoice, type VoicePersona } from "@/lib/voices";
import type { Pronunciation } from "@/lib/types";

let currentAudio: HTMLAudioElement | null = null;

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
    if (["natural", "neural", "online", "premium", "enhanced"].some((hint) => name.includes(hint))) score += 6;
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
  const audio = currentAudio;
  currentAudio = null;
  if (audio) {
    audio.pause();
    audio.src = "";
  }
}

export function playClip(src: string, onProgress?: (value: number) => void) {
  stopSpeaking();
  return new Promise<void>((resolve, reject) => {
    const audio = new Audio(src);
    currentAudio = audio;
    audio.onended = () => {
      onProgress?.(1);
      if (currentAudio === audio) currentAudio = null;
      resolve();
    };
    audio.onerror = () => {
      if (currentAudio !== audio) {
        resolve();
        return;
      }
      currentAudio = null;
      reject(new Error("audio"));
    };
    audio.ontimeupdate = () => {
      if (audio.duration && Number.isFinite(audio.duration)) onProgress?.(audio.currentTime / audio.duration);
    };
    void audio.play().catch((error) => {
      if (currentAudio === audio) currentAudio = null;
      reject(error);
    });
  });
}

function speakOnce(text: string, persona: VoicePersona) {
  return new Promise<void>((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = persona.lang;
    utterance.pitch = persona.pitch;
    utterance.rate = persona.rate;
    const voice = pickVoice(persona);
    if (voice) utterance.voice = voice;
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export async function browserSpeak(text: string, voiceId: string, onProgress?: (value: number) => void) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const persona = getVoice(voiceId);
  const parts = text.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
  const sentences = parts.length ? parts : [text];
  for (let index = 0; index < sentences.length; index += 1) {
    onProgress?.((index + 0.15) / sentences.length);
    await speakOnce(sentences[index], persona);
    if (index < sentences.length - 1) await new Promise((resolve) => window.setTimeout(resolve, 160));
  }
  onProgress?.(1);
}

export async function speakText(text: string, voiceId: string, onProgress?: (value: number) => void) {
  onProgress?.(0.05);
  const clip = clipForText(voiceId, text);
  if (clip) {
    try {
      await playClip(clip, onProgress);
      return;
    } catch {
      // Fall through to live neural speech.
    }
  }
  try {
    const response = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, voiceId }),
    });
    const type = response.headers.get("content-type") || "";
    if (response.ok && type.includes("audio")) {
      const url = URL.createObjectURL(await response.blob());
      try {
        await playClip(url, onProgress);
      } finally {
        URL.revokeObjectURL(url);
      }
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
