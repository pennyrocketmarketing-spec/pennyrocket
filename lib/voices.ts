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
  preferNames: string[];
}

export const VOICES: VoicePersona[] = [
  {
    id: "ava",
    name: "Ava",
    description: "Professional, energetic, polished",
    detail: "Middle-aged, female, British English",
    seconds: 8,
    gender: "female",
    lang: "en-GB",
    pitch: 1.12,
    rate: 1.02,
    preferNames: ["Google UK English Female", "Libby", "Sonia", "Fiona", "Kate", "Serena"],
    sample:
      "Good morning, you've reached the practice. I'm Ava. I can book an appointment, answer a question, or take a message for the team. How can I help you today?",
  },
  {
    id: "emily",
    name: "Emily",
    description: "Professional, calm, young",
    detail: "Young, female, British English",
    seconds: 7,
    gender: "female",
    lang: "en-GB",
    pitch: 1.22,
    rate: 0.95,
    preferNames: ["Serena", "Google UK English Female", "Kathy", "Moira"],
    sample:
      "Hello, you're through to Emily. I'll take this gently and clearly. Tell me what you need, and I'll either sort it or make sure the right person calls you back.",
  },
  {
    id: "grace",
    name: "Grace",
    description: "Authoritative, understated, young",
    detail: "Young, female, British English",
    seconds: 8,
    gender: "female",
    lang: "en-GB",
    pitch: 0.98,
    rate: 0.9,
    preferNames: ["Fiona", "Kate", "Google UK English Female"],
    sample:
      "Good afternoon. Grace speaking. I can take the details of your enquiry, check what the team can offer, and book a time that suits you. Where would you like to start?",
  },
  {
    id: "james",
    name: "James",
    description: "Neutral, calm, clear",
    detail: "Young, male, British English",
    seconds: 7,
    gender: "male",
    lang: "en-GB",
    pitch: 0.86,
    rate: 1,
    preferNames: ["Google UK English Male", "Daniel", "Arthur", "Oliver", "Rishi"],
    sample:
      "Hello, James here. I can help with bookings, messages, and the questions your website already answers. What can I do for you?",
  },
  {
    id: "amara",
    name: "Amara",
    description: "Warm, measured, clear",
    detail: "Middle-aged, female, international English",
    seconds: 8,
    gender: "female",
    lang: "en-US",
    pitch: 1.05,
    rate: 0.94,
    preferNames: ["Samantha", "Google US English", "Victoria", "Tessa", "Allison"],
    sample:
      "Hello, I'm Amara. I'll keep this warm and straightforward. Share your name and what you need, and I'll look after the rest of the call.",
  },
];

export function getVoice(id: string | null | undefined) {
  return VOICES.find((voice) => voice.id === id) || VOICES[0];
}
