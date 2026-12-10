import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

async function getModifier(id: string, restaurantId: string) {
  return prisma.modifier.findFirst({
    where: { id, modifierGroup: { restaurantId } },
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const modifier = await getModifier(params.id, auth.restaurantId);
  if (!modifier) return fail("Modifier not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  const updated = await prisma.modifier.update({
    where: { id: params.id },
    data: {
      ...(typeof u.name === "string" && { name: u.name.trim() }),
      ...(typeof u.priceAdjustment === "number" && { priceAdjustment: u.priceAdjustment }),
      ...(typeof u.isAvailable === "boolean" && { isAvailable: u.isAvailable }),
      ...(typeof u.sortOrder === "number" && { sortOrder: u.sortOrder }),
    },
  });

  return ok(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const modifier = await getModifier(params.id, auth.restaurantId);
  if (!modifier) return fail("Modifier not found", [], 404);

  await prisma.modifier.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
