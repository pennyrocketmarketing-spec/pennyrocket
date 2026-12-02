import { getSessionUser, isLocked } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  return Response.json({
    user: user ? { name: user.name, email: user.email, role: user.role } : null,
    locked: isLocked(),
  });
}
