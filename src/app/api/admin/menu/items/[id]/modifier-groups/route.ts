import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

// Link a modifier group to a menu item
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { modifierGroupId } = body as Record<string, unknown>;
  if (!modifierGroupId || typeof modifierGroupId !== "string")
    return fail("modifierGroupId is required");

  // Verify item and modifier group both belong to this restaurant
  const item = await prisma.menuItem.findFirst({
    where: { id: params.id, category: { restaurantId: auth.restaurantId } },
  });
  if (!item) return fail("Item not found", [], 404);

  const group = await prisma.modifierGroup.findFirst({
    where: { id: modifierGroupId, restaurantId: auth.restaurantId },
  });
  if (!group) return fail("Modifier group not found", [], 404);

  const link = await prisma.menuItemModifierGroup.upsert({
    where: { menuItemId_modifierGroupId: { menuItemId: params.id, modifierGroupId } },
    create: { menuItemId: params.id, modifierGroupId },
    update: {},
  });

  return ok(link, 201);
}

// Unlink a modifier group from a menu item
export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { modifierGroupId } = body as Record<string, unknown>;
  if (!modifierGroupId || typeof modifierGroupId !== "string")
    return fail("modifierGroupId is required");

  const item = await prisma.menuItem.findFirst({
    where: { id: params.id, category: { restaurantId: auth.restaurantId } },
  });
  if (!item) return fail("Item not found", [], 404);

  await prisma.menuItemModifierGroup.deleteMany({
    where: { menuItemId: params.id, modifierGroupId },
  });

  return ok({ unlinked: true });
}
