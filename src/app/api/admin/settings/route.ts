import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: auth.restaurantId },
    include: { outlets: { where: { isActive: true }, take: 1 } },
  });
  if (!restaurant) return fail("Restaurant not found", [], 404);

  return ok({ restaurant, outlet: restaurant.outlets[0] ?? null });
}

export async function PATCH(req: NextRequest) {
  const auth = requireRole(req, "OWNER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  const updated = await prisma.restaurant.update({
    where: { id: auth.restaurantId },
    data: {
      ...(typeof u.name === "string" && { name: u.name.trim() }),
      ...(u.description !== undefined && { description: u.description as string | null }),
      ...(u.phone !== undefined && { phone: u.phone as string | null }),
      ...(u.email !== undefined && { email: u.email as string | null }),
      ...(u.logoUrl !== undefined && { logoUrl: u.logoUrl as string | null }),
      ...(typeof u.currency === "string" && { currency: u.currency }),
      ...(typeof u.taxRate === "number" && { taxRate: Math.max(0, Math.min(1, u.taxRate)) }),
      ...(u.theme !== undefined && u.theme !== null && { theme: u.theme as Record<string, string> }),
    },
  });

  return ok(updated);
}
