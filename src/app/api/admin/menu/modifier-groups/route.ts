import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const groups = await prisma.modifierGroup.findMany({
    where: { restaurantId: auth.restaurantId },
    orderBy: { sortOrder: "asc" },
    include: {
      modifiers: { orderBy: { sortOrder: "asc" } },
      _count: { select: { menuItems: true } },
    },
  });

  return ok(groups);
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { name, isRequired, minSelections, maxSelections, sortOrder, modifiers } =
    body as Record<string, unknown>;

  if (!name || typeof name !== "string" || name.trim().length < 1)
    return fail("Modifier group name is required");

  const count = await prisma.modifierGroup.count({ where: { restaurantId: auth.restaurantId } });

  const group = await prisma.modifierGroup.create({
    data: {
      restaurantId: auth.restaurantId,
      name: (name as string).trim(),
      isRequired: typeof isRequired === "boolean" ? isRequired : false,
      minSelections: typeof minSelections === "number" ? minSelections : 0,
      maxSelections: typeof maxSelections === "number" ? maxSelections : 1,
      sortOrder: typeof sortOrder === "number" ? sortOrder : count,
      ...(Array.isArray(modifiers) && modifiers.length > 0 && {
        modifiers: {
          create: (modifiers as Array<{ name: string; priceAdjustment?: number; sortOrder?: number }>)
            .filter((m) => m.name)
            .map((m, i) => ({
              name: m.name.trim(),
              priceAdjustment: m.priceAdjustment ?? 0,
              sortOrder: m.sortOrder ?? i,
            })),
        },
      }),
    },
    include: {
      modifiers: { orderBy: { sortOrder: "asc" } },
      _count: { select: { menuItems: true } },
    },
  });

  return ok(group, 201);
}
