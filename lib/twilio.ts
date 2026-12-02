import { createHmac, timingSafeEqual } from "crypto";

export function xmlEscape(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function requestUrl(req: Request) {
  const url = new URL(req.url);
  const proto = (req.headers.get("x-forwarded-proto") || url.protocol.replace(":", "")).split(",")[0].trim();
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || url.host).split(",")[0].trim();
  return `${proto}://${host}${url.pathname}${url.search}`;
}

export function validTwilioSignature(url: string, params: URLSearchParams, signature: string | null) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return true;
  if (!signature) return false;
  const payload =
    url +
    [...params.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => key + value)
      .join("");
  const expected = createHmac("sha1", token).update(payload).digest("base64");
  const left = Buffer.from(expected);
  const right = Buffer.from(signature);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function twiml(inner: string) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response>${inner}</Response>`;
}

export function sayAndGather(speech: string, action: string, voice = "Polly.Amy-Neural") {
  const say = `<Say language="en-GB" voice="${xmlEscape(voice)}">${xmlEscape(speech)}</Say>`;
  const gather = `<Gather input="speech" action="${xmlEscape(action)}" method="POST" speechTimeout="auto" language="en-GB">${say}</Gather><Say language="en-GB" voice="${xmlEscape(voice)}">Sorry, I didn't catch that. Please call back when you're ready.</Say>`;
  return twiml(gather);
}
