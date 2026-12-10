import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

const ITEM_INCLUDE = {
  category: { select: { id: true, name: true } },
  modifierGroups: { include: { modifierGroup: { select: { id: true, name: true } } } },
} as const;

async function getItem(id: string, restaurantId: string) {
  return prisma.menuItem.findFirst({
    where: { id, category: { restaurantId } },
    include: ITEM_INCLUDE,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const item = await getItem(params.id, auth.restaurantId);
  if (!item) return fail("Item not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  // If categoryId is changing, verify new category belongs to this restaurant
  if (u.categoryId && typeof u.categoryId === "string") {
    const newCat = await prisma.menuCategory.findFirst({
      where: { id: u.categoryId, restaurantId: auth.restaurantId },
    });
    if (!newCat) return fail("Category not found", [], 404);
  }

  const updated = await prisma.menuItem.update({
    where: { id: params.id },
    data: {
      ...(typeof u.name === "string" && { name: u.name.trim() }),
      ...(u.description !== undefined && { description: u.description as string | null }),
      ...(u.imageUrl !== undefined && { imageUrl: u.imageUrl as string | null }),
      ...(typeof u.basePrice === "number" && { basePrice: Math.round((u.basePrice as number) * 100) / 100 }),
      ...(typeof u.categoryId === "string" && { categoryId: u.categoryId }),
      ...(typeof u.sortOrder === "number" && { sortOrder: u.sortOrder }),
      ...(typeof u.isAvailable === "boolean" && { isAvailable: u.isAvailable }),
      ...(u.calories !== undefined && { calories: u.calories as number | null }),
      ...(u.protein !== undefined && { protein: u.protein as number | null }),
      ...(u.fats !== undefined && { fats: u.fats as number | null }),
      ...(u.carbs !== undefined && { carbs: u.carbs as number | null }),
    },
    include: ITEM_INCLUDE,
  });

  return ok(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const item = await getItem(params.id, auth.restaurantId);
  if (!item) return fail("Item not found", [], 404);

  await prisma.menuItem.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
