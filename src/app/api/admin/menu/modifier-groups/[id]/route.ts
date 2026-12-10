import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

const GROUP_INCLUDE = {
  modifiers: { orderBy: { sortOrder: "asc" as const } },
  _count: { select: { menuItems: true } },
} as const;

async function getGroup(id: string, restaurantId: string) {
  return prisma.modifierGroup.findFirst({ where: { id, restaurantId }, include: GROUP_INCLUDE });
}

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const group = await getGroup(params.id, auth.restaurantId);
  if (!group) return fail("Modifier group not found", [], 404);
  return ok(group);
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const group = await getGroup(params.id, auth.restaurantId);
  if (!group) return fail("Modifier group not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const u = body as Record<string, unknown>;

  const updated = await prisma.modifierGroup.update({
    where: { id: params.id },
    data: {
      ...(typeof u.name === "string" && { name: u.name.trim() }),
      ...(typeof u.isRequired === "boolean" && { isRequired: u.isRequired }),
      ...(typeof u.minSelections === "number" && { minSelections: u.minSelections }),
      ...(typeof u.maxSelections === "number" && { maxSelections: u.maxSelections }),
      ...(typeof u.sortOrder === "number" && { sortOrder: u.sortOrder }),
    },
    include: GROUP_INCLUDE,
  });

  return ok(updated);
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const group = await getGroup(params.id, auth.restaurantId);
  if (!group) return fail("Modifier group not found", [], 404);

  if (group._count.menuItems > 0) {
    return fail(
      `Cannot delete a modifier group linked to ${group._count.menuItems} item${group._count.menuItems === 1 ? "" : "s"}. Unlink from items first.`,
      [],
      409,
    );
  }

  await prisma.modifierGroup.delete({ where: { id: params.id } });
  return ok({ deleted: true });
}
