import type { VoiceId } from "./types";

export interface VoicePersona {
  id: VoiceId;
  name: string;
  description: string;
  detail: string;
  seconds: number;
  gender: "female" | "male";
  lang: string;
  pitch: number;
  rate: number;
  sample: string;
  greeting: string;
  previewSrc: string;
  greetingSrc: string;
  edgeVoice: string;
  edgeRate: string;
  edgePitch: string;
  pollyVoice: string;
  elevenVoiceId: string;
  elevenStability: number;
  elevenSimilarity: number;
  elevenStyle: number;
  openaiVoice: string;
  openaiInstructions: string;
  preferNames: string[];
}

const british =
  "You are a real person answering the phone for a UK business. Speak with a warm, natural British accent, contractions, and a gentle pace. Do not sound like a recording or a robot. No bullet points.";

export const VOICES: VoicePersona[] = [
  {
    id: "ava",
    name: "Ava",
    description: "Warm, polished, British",
    detail: "Female, British English, neural",
    seconds: 9,
    gender: "female",
    lang: "en-GB",
    pitch: 1.05,
    rate: 0.96,
    sample:
      "Good morning, you've reached us. I'm Ava. I can book an appointment, answer a question, or take a message for the team. How can I help you today?",
    greeting:
      "Hello, you've reached PennyRocket. I'm Ava. I can talk you through the plans, or book a demo with the team. What would you like to do?",
    previewSrc: "/voices/ava-preview.mp3",
    greetingSrc: "/voices/ava-greeting.mp3",
    edgeVoice: "en-GB-SoniaNeural",
    edgeRate: "-4%",
    edgePitch: "+2Hz",
    pollyVoice: "Polly.Amy-Neural",
    elevenVoiceId: "XB0fDUnXU5powFXDhCwa",
    elevenStability: 0.42,
    elevenSimilarity: 0.8,
    elevenStyle: 0.28,
    openaiVoice: "coral",
    openaiInstructions: `${british} You sound like a confident receptionist in her thirties, friendly and unhurried.`,
    preferNames: ["Natural", "Neural", "Sonia", "Google UK English Female", "Libby", "Serena", "Kate"],
  },
  {
    id: "emily",
    name: "Emily",
    description: "Bright, friendly, young",
    detail: "Female, British English, neural",
    seconds: 8,
    gender: "female",
    lang: "en-GB",
    pitch: 1.12,
    rate: 1.02,
    sample:
      "Hi, you're through to Emily. Tell me what you need, and I'll either sort it, or make sure the right person calls you back.",
    greeting: "Hi, Emily speaking. I can take a message, or help you book a time. What can I do for you?",
    previewSrc: "/voices/emily-preview.mp3",
    greetingSrc: "/voices/emily-greeting.mp3",
    edgeVoice: "en-GB-LibbyNeural",
    edgeRate: "+6%",
    edgePitch: "+4Hz",
    pollyVoice: "Polly.Emma-Neural",
    elevenVoiceId: "pFZP5JQG7iQjIQuC4Bku",
    elevenStability: 0.38,
    elevenSimilarity: 0.78,
    elevenStyle: 0.4,
    openaiVoice: "nova",
    openaiInstructions: `${british} You sound young, bright, and genuinely pleased to help.`,
    preferNames: ["Natural", "Neural", "Libby", "Google UK English Female", "Serena", "Kathy"],
  },
  {
    id: "grace",
    name: "Grace",
    description: "Poised, calm, clear",
    detail: "Female, British English, neural",
    seconds: 9,
    gender: "female",
    lang: "en-GB",
    pitch: 0.96,
    rate: 0.9,
    sample:
      "Good afternoon. Grace speaking. I can take the details of your enquiry, and book a time that suits you. Where would you like to start?",
    greeting: "Good afternoon, you're through to Grace. Tell me what you need, and I'll keep this calm and clear.",
    previewSrc: "/voices/grace-preview.mp3",
    greetingSrc: "/voices/grace-greeting.mp3",
    edgeVoice: "en-GB-MaisieNeural",
    edgeRate: "-12%",
    edgePitch: "-2Hz",
    pollyVoice: "Polly.Amy-Neural",
    elevenVoiceId: "pMsXgVXv3BLzUgSXRplE",
    elevenStability: 0.55,
    elevenSimilarity: 0.75,
    elevenStyle: 0.15,
    openaiVoice: "shimmer",
    openaiInstructions: `${british} You sound poised and calm, with a slightly slower pace and no rush.`,
    preferNames: ["Natural", "Neural", "Maisie", "Google UK English Female", "Fiona", "Kate"],
  },
  {
    id: "james",
    name: "James",
    description: "Calm, trustworthy, clear",
    detail: "Male, British English, neural",
    seconds: 8,
    gender: "male",
    lang: "en-GB",
    pitch: 0.92,
    rate: 0.96,
    sample:
      "Hello, James here. I can help with bookings, messages, and the everyday questions. What can I do for you?",
    greeting: "Hello, James speaking. I can book a time, or take a message for the team. How can I help?",
    previewSrc: "/voices/james-preview.mp3",
    greetingSrc: "/voices/james-greeting.mp3",
    edgeVoice: "en-GB-RyanNeural",
    edgeRate: "-3%",
    edgePitch: "-2Hz",
    pollyVoice: "Polly.Brian-Neural",
    elevenVoiceId: "onwK4e9ZLuTAKqWW03F9",
    elevenStability: 0.5,
    elevenSimilarity: 0.78,
    elevenStyle: 0.2,
    openaiVoice: "ash",
    openaiInstructions: `${british} You are a calm British man. Steady, warm, and easy to trust.`,
    preferNames: ["Natural", "Neural", "Ryan", "Google UK English Male", "Daniel", "Arthur", "Brian"],
  },
  {
    id: "amara",
    name: "Amara",
    description: "Warm, international English",
    detail: "Female, Nigerian English, neural",
    seconds: 9,
    gender: "female",
    lang: "en-NG",
    pitch: 1.02,
    rate: 0.95,
    sample:
      "Hello, I'm Amara. I'll keep this warm and straightforward. Share your name, and what you need, and I'll look after the rest of the call.",
    greeting: "Hello, you've reached us. I'm Amara. Tell me your name, and what you need, and I'll take it from here.",
    previewSrc: "/voices/amara-preview.mp3",
    greetingSrc: "/voices/amara-greeting.mp3",
    edgeVoice: "en-NG-EzinneNeural",
    edgeRate: "-2%",
    edgePitch: "+1Hz",
    pollyVoice: "Polly.Ayanda-Neural",
    elevenVoiceId: "XrExE9yKIg1WjnnlVkGX",
    elevenStability: 0.4,
    elevenSimilarity: 0.82,
    elevenStyle: 0.35,
    openaiVoice: "ballad",
    openaiInstructions:
      "You are a real person answering the phone. Speak warm international English, with a gentle West African cadence, contractions, and a human pace. Do not sound American, robotic, or like you are reading a script.",
    preferNames: ["Natural", "Neural", "Ezinne", "Leah", "Google US English", "Samantha", "Tessa"],
  },
];

export function getVoice(id: string | null | undefined) {
  return VOICES.find((voice) => voice.id === id) || VOICES[0];
}

export function clipForText(voiceId: string, text: string) {
  const persona = getVoice(voiceId);
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized === persona.sample) return persona.previewSrc;
  if (normalized === persona.greeting) return persona.greetingSrc;
  return null;
}
