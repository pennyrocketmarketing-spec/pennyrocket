import { fail, readJson } from "@/lib/http";
import { assertPublicHttpUrl } from "@/lib/ssrf";
import { getSessionUser, isLocked } from "@/lib/session";
import { withDb } from "@/lib/store";
import { nowIso, uid } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to send a test webhook.", 401);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const receptionistId = String(body.receptionistId || "");
  const target = await withDb((db) => {
    const receptionist = db.receptionists.find((item) => item.id === receptionistId);
    if (!receptionist) return null;
    if (user && user.role !== "owner" && receptionist.userId !== user.id) return "forbidden" as const;
    return { url: String(body.url || receptionist.webhookUrl || ""), name: receptionist.businessName };
  });
  if (target === "forbidden") return fail("You can only test your own webhook.", 403);
  if (!target) return fail("Receptionist not found.", 404);
  if (!target.url) return fail("Add a webhook URL first.");

  const payload = {
    type: "call.completed",
    test: true,
    createdAt: nowIso(),
    business: target.name,
    call: {
      id: "test_call",
      caller: { name: "Alex Taylor", phone: "07700 900111", email: "alex@example.co.uk" },
      intent: "Book an appointment",
      sentiment: "positive",
      summary: "Test webhook from the PennyRocket dashboard.",
    },
  };

  let status = 0;
  let ok = false;
  let snippet = "";
  try {
    await assertPublicHttpUrl(target.url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(target.url, {
        method: "POST",
        redirect: "manual",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "User-Agent": "PennyRocketWebhook/1.0" },
        body: JSON.stringify(payload),
      });
      status = response.status;
      ok = response.ok;
      snippet = (await response.text()).slice(0, 500);
      if ([301, 302, 303, 307, 308].includes(response.status)) {
        ok = false;
        snippet = "Redirects are not followed for webhooks.";
      }
    } finally {
      clearTimeout(timer);
    }
  } catch (error) {
    ok = false;
    snippet = error instanceof Error ? error.message : "The webhook could not be reached.";
  }

  const record = await withDb((db) => {
    const entry = {
      id: uid("hook"),
      receptionistId,
      url: target.url,
      status: status || undefined,
      ok,
      responseSnippet: snippet,
      createdAt: nowIso(),
    };
    db.webhookTests.push(entry);
    const receptionist = db.receptionists.find((item) => item.id === receptionistId);
    if (receptionist && body.url) receptionist.webhookUrl = target.url;
    return entry;
  }, true);

  return Response.json({ result: record, payload });
}
