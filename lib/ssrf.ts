import { lookup } from "dns/promises";

function ipv4Private(address: string) {
  const parts = address.split(".").map((part) => Number(part));
  if (parts.length !== 4 || parts.some((part) => Number.isNaN(part))) return false;
  const [a, b] = parts;
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

function ipPrivate(address: string) {
  const value = address.toLowerCase();
  if (value === "::1" || value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe80")) return true;
  if (value.startsWith("::ffff:")) return ipv4Private(value.slice(7));
  return ipv4Private(value);
}

export async function assertPublicHttpUrl(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a full website address, including https://");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only public http and https addresses can be fetched.");
  }
  if (url.username || url.password) {
    throw new Error("Remove the username and password from the address.");
  }
  const host = url.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal" ||
    host === "0.0.0.0"
  ) {
    throw new Error("That address can't be fetched from PennyRocket.");
  }
  if (ipPrivate(host)) {
    throw new Error("That address can't be fetched from PennyRocket.");
  }
  try {
    const records = await lookup(host, { all: true, verbatim: true });
    if (!records.length || records.some((record) => ipPrivate(record.address))) {
      throw new Error("That address can't be fetched from PennyRocket.");
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes("can't be fetched")) throw error;
    throw new Error("That website could not be reached. Add the description yourself.");
  }
  return url;
}

export async function safeFetch(raw: string, timeoutMs = 8000) {
  let current = raw;
  for (let hop = 0; hop < 4; hop += 1) {
    await assertPublicHttpUrl(current);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "PennyRocketBot/1.0 (+https://pennyrocket.co.uk)",
          Accept: "text/html,text/plain;q=0.9,*/*;q=0.1",
        },
      });
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) throw new Error("The website returned a redirect without a destination.");
        current = new URL(location, current).toString();
        continue;
      }
      return response;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error("That website redirected too many times.");
}
