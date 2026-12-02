export async function readJson(req: Request) {
  const text = await req.text();
  if (text.length > 120_000) {
    throw new Error("That request is too large.");
  }
  if (!text.trim()) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error("The request was not valid JSON.");
  }
}

export function fail(message: string, status = 400) {
  return Response.json({ error: message }, { status });
}
