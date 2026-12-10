import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  const outlet = await prisma.outlet.findFirst({
    where: { restaurantId: auth.restaurantId, isActive: true },
    select: { id: true },
  });
  if (!outlet) return fail("Outlet not found", [], 404);

  const updated = await prisma.outlet.update({
    where: { id: outlet.id },
    data: {
      ...(typeof u.name === "string" && { name: u.name.trim() }),
      ...(u.address !== undefined && { address: u.address as string | null }),
      ...(u.phone !== undefined && { phone: u.phone as string | null }),
      ...(typeof u.autoConfirmOrders === "boolean" && { autoConfirmOrders: u.autoConfirmOrders }),
    },
  });

  return ok(updated);
}
