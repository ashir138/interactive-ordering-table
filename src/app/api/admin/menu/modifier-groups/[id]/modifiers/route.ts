import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

// Add a modifier to a modifier group
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const group = await prisma.modifierGroup.findFirst({
    where: { id: params.id, restaurantId: auth.restaurantId },
    include: { _count: { select: { modifiers: true } } },
  });
  if (!group) return fail("Modifier group not found", [], 404);

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { name, priceAdjustment, sortOrder } = body as Record<string, unknown>;

  if (!name || typeof name !== "string" || name.trim().length < 1)
    return fail("Modifier name is required");

  const modifier = await prisma.modifier.create({
    data: {
      modifierGroupId: params.id,
      name: (name as string).trim(),
      priceAdjustment: typeof priceAdjustment === "number" ? priceAdjustment : 0,
      sortOrder: typeof sortOrder === "number" ? sortOrder : group._count.modifiers,
    },
  });

  return ok(modifier, 201);
}
