import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

async function getCategory(id: string, restaurantId: string) {
  return prisma.menuCategory.findFirst({ where: { id, restaurantId } });
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const cat = await getCategory(params.id, auth.restaurantId);
  if (!cat) return fail("Category not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const updates = body as Record<string, unknown>;

  const updated = await prisma.menuCategory.update({
    where: { id: params.id },
    data: {
      ...(typeof updates.name === "string" && { name: updates.name.trim() }),
      ...(updates.description !== undefined && { description: updates.description as string | null }),
      ...(updates.imageUrl !== undefined && { imageUrl: updates.imageUrl as string | null }),
      ...(typeof updates.sortOrder === "number" && { sortOrder: updates.sortOrder }),
      ...(typeof updates.isActive === "boolean" && { isActive: updates.isActive }),
      ...(typeof updates.isBuilderStep === "boolean" && { isBuilderStep: updates.isBuilderStep }),
      ...(typeof updates.displayMode === "string" && { displayMode: updates.displayMode }),
      ...(typeof updates.minItems === "number" && { minItems: updates.minItems }),
      ...(updates.maxItems !== undefined && { maxItems: updates.maxItems as number | null }),
    },
    include: { _count: { select: { items: true } } },
  });

  return ok(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const cat = await getCategory(params.id, auth.restaurantId);
  if (!cat) return fail("Category not found", [], 404);

  const itemCount = await prisma.menuItem.count({ where: { categoryId: params.id } });
  if (itemCount > 0) {
    return fail(`Cannot delete a category with ${itemCount} item${itemCount === 1 ? "" : "s"}. Move or delete the items first.`, [], 409);
  }

  await prisma.menuCategory.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
