import { spawn } from "child_process";
import { mkdtemp, readFile, rm } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { EdgeTTS } from "edge-tts-universal";
import { getVoice, type VoicePersona } from "./voices";

let pythonAvailable: boolean | null = null;
let edgeUniversalAvailable = true;

async function elevenLabs(text: string, persona: VoicePersona) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return null;
  const voice = process.env[`ELEVENLABS_VOICE_${persona.id.toUpperCase()}`] || process.env.ELEVENLABS_VOICE_ID || persona.elevenVoiceId;
  if (!voice) return null;
  const response = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}`, {
    method: "POST",
    headers: {
      "xi-api-key": key,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_MODEL || "eleven_turbo_v2_5",
      voice_settings: {
        stability: persona.elevenStability,
        similarity_boost: persona.elevenSimilarity,
        style: persona.elevenStyle,
        use_speaker_boost: true,
      },
    }),
  });
  if (!response.ok) return null;
  return Buffer.from(await response.arrayBuffer());
}

async function openAi(text: string, persona: VoicePersona) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  const response = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
      voice: persona.openaiVoice,
      input: text,
      instructions: persona.openaiInstructions,
      response_format: "mp3",
    }),
  });
  if (!response.ok) return null;
  return Buffer.from(await response.arrayBuffer());
}

async function pythonEdge(text: string, persona: VoicePersona) {
  if (pythonAvailable === false) return null;
  const dir = await mkdtemp(path.join(tmpdir(), "pr-tts-"));
  const file = path.join(dir, "speech.mp3");
  const code = `
import asyncio, edge_tts
async def main():
    await edge_tts.Communicate(${JSON.stringify(text)}, ${JSON.stringify(persona.edgeVoice)}, rate=${JSON.stringify(persona.edgeRate)}, pitch=${JSON.stringify(persona.edgePitch)}).save(${JSON.stringify(file)})
asyncio.run(main())
`;
  const ok = await new Promise<boolean>((resolve) => {
    const child = spawn("python3", ["-c", code], { timeout: 20000 });
    child.on("error", () => resolve(false));
    child.on("close", (status) => resolve(status === 0));
  });
  if (!ok) {
    pythonAvailable = false;
    await rm(dir, { recursive: true, force: true }).catch(() => undefined);
    return null;
  }
  pythonAvailable = true;
  const audio = await readFile(file).catch(() => Buffer.alloc(0));
  await rm(dir, { recursive: true, force: true }).catch(() => undefined);
  return audio.length > 500 ? audio : null;
}

async function edgeUniversal(text: string, persona: VoicePersona) {
  if (!edgeUniversalAvailable) return null;
  try {
    const tts = new EdgeTTS(text, persona.edgeVoice, { rate: persona.edgeRate, pitch: persona.edgePitch });
    const result = await Promise.race([
      tts.synthesize(),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 2500)),
    ]);
    const audio = Buffer.from(await result.audio.arrayBuffer());
    if (audio.length < 500) throw new Error("empty audio");
    return audio;
  } catch {
    edgeUniversalAvailable = false;
    return null;
  }
}

export async function synthesizeNeural(text: string, voiceId: string) {
  const persona = getVoice(voiceId);
  const spoken = text.trim().slice(0, 1200);
  if (!spoken) return null;
  return (await elevenLabs(spoken, persona)) || (await openAi(spoken, persona)) || (await pythonEdge(spoken, persona)) || (await edgeUniversal(spoken, persona));
}
