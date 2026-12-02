import { fail, readJson } from "@/lib/http";
import { getSessionUser, isLocked } from "@/lib/session";
import { withDb } from "@/lib/store";
import { apiKey } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (isLocked() && !user) return fail("Sign in to regenerate the API key.", 401);
  let body: Record<string, unknown>;
  try {
    body = await readJson(req);
  } catch (error) {
    return fail(error instanceof Error ? error.message : "Bad request");
  }
  const updated = await withDb((db) => {
    const receptionist = db.receptionists.find((item) => item.id === String(body.receptionistId || ""));
    if (!receptionist) return null;
    if (user && user.role !== "owner" && receptionist.userId !== user.id) return "forbidden" as const;
    receptionist.apiKey = apiKey();
    receptionist.updatedAt = new Date().toISOString();
    return { apiKey: receptionist.apiKey };
  }, true);
  if (updated === "forbidden") return fail("You can only rotate your own key.", 403);
  if (!updated) return fail("Receptionist not found.", 404);
  return Response.json(updated);
}
