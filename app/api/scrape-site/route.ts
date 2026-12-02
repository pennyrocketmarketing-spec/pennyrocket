import { fail, readJson } from "@/lib/http";
import { rateLimit } from "@/lib/rate-limit";
import { safeFetch } from "@/lib/ssrf";
import { clientIp } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function decode(value: string) {
  return value
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function metaContent(html: string, name: string) {
  const pattern = new RegExp(`<meta[^>]+(?:name|property)=["']${name}["'][^>]*>`, "i");
  const tag = html.match(pattern)?.[0] || "";
  const content = tag.match(/content=["']([^"']+)["']/i)?.[1];
  if (content) return decode(content);
  const reversed = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${name}["']`, "i");
  return decode(html.match(reversed)?.[1] || "");
}

export async function POST(req: Request) {
  const limit = rateLimit(`scrape:${clientIp(req)}`, 12, 10 * 60 * 1000);
  if (!limit.ok) return fail("Too many website lookups. Add the description manually for now.", 429);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const raw = String(body.url || "").trim();
  if (!raw) return fail("Add a website address, or describe the business yourself.");

  try {
    const response = await safeFetch(raw);
    if (!response.ok) {
      return Response.json({
        ok: false,
        error: `The website returned ${response.status}. You can add the description yourself.`,
      });
    }
    const type = response.headers.get("content-type") || "";
    if (type && !/text\/html|text\/plain|application\/xhtml/.test(type)) {
      return Response.json({ ok: false, error: "That address did not return a web page. Add the description yourself." });
    }
    const reader = response.body?.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;
    if (reader) {
      while (received < 400_000) {
        const step = await reader.read();
        if (step.done) break;
        received += step.value.byteLength;
        chunks.push(step.value);
      }
      await reader.cancel().catch(() => undefined);
    }
    const html = new TextDecoder().decode(Buffer.concat(chunks));
    const title = decode((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || metaContent(html, "og:title"))).slice(0, 120);
    const description = (metaContent(html, "description") || metaContent(html, "og:description")).slice(0, 500);
    const headings = [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi)]
      .map((match) => decode(match[1]))
      .filter((item) => item.length > 2 && item.length < 80)
      .slice(0, 12);
    const paragraphs = [...html.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((match) => decode(match[1]))
      .filter((item) => item.length > 40)
      .slice(0, 6);
    const services = [...new Set(headings.map((item) => item.replace(/\s+/g, " ")))].slice(0, 8);
    const combined = [description, paragraphs.join(" ")].filter(Boolean).join(" ").slice(0, 900);
    if (!title && !combined) {
      return Response.json({ ok: false, error: "No readable text was found. Add the description yourself." });
    }
    return Response.json({
      ok: true,
      title,
      description: combined || description,
      headings,
      services,
    });
  } catch (error) {
    return Response.json({
      ok: false,
      error: error instanceof Error ? error.message : "That website could not be reached. Add the description yourself.",
    });
  }
}
