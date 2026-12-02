import { fail } from "@/lib/http";
import { PRODUCT_ID } from "@/lib/seed";
import { withDb } from "@/lib/store";
import { toPublic } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || PRODUCT_ID;
  const profile = await withDb((db) => {
    const receptionist = db.receptionists.find((item) => item.id === id) || db.receptionists.find((item) => item.kind === "product");
    return receptionist ? toPublic(receptionist) : null;
  });
  if (!profile) return fail("Receptionist not found.", 404);
  return Response.json({ profile });
}
