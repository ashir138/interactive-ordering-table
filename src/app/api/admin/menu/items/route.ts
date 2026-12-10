import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const { searchParams } = new URL(req.url);
  const categoryId = searchParams.get("categoryId");

  const items = await prisma.menuItem.findMany({
    where: {
      category: { restaurantId: auth.restaurantId },
      ...(categoryId && { categoryId }),
    },
    orderBy: [{ categoryId: "asc" }, { sortOrder: "asc" }],
    include: {
      category: { select: { id: true, name: true } },
      modifierGroups: {
        include: {
          modifierGroup: { select: { id: true, name: true } },
        },
      },
    },
  });

  return ok(items);
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { categoryId, name, description, basePrice, imageUrl, calories, protein, fats, carbs, sortOrder, isAvailable, modifierGroupIds } =
    body as Record<string, unknown>;

  if (!name || typeof name !== "string" || name.trim().length < 1)
    return fail("Item name is required");
  if (typeof basePrice !== "number" || basePrice < 0)
    return fail("basePrice must be a non-negative number");
  if (!categoryId || typeof categoryId !== "string")
    return fail("categoryId is required");

  // Verify category belongs to this restaurant
  const category = await prisma.menuCategory.findFirst({
    where: { id: categoryId as string, restaurantId: auth.restaurantId },
  });
  if (!category) return fail("Category not found", [], 404);

  const itemCount = await prisma.menuItem.count({ where: { categoryId: categoryId as string } });

  const item = await prisma.menuItem.create({
    data: {
      categoryId: categoryId as string,
      name: (name as string).trim(),
      description: typeof description === "string" ? description.trim() || null : null,
      basePrice: Math.round((basePrice as number) * 100) / 100,
      imageUrl: typeof imageUrl === "string" ? imageUrl.trim() || null : null,
      calories: typeof calories === "number" ? calories : null,
      protein: typeof protein === "number" ? protein : null,
      fats: typeof fats === "number" ? fats : null,
      carbs: typeof carbs === "number" ? carbs : null,
      sortOrder: typeof sortOrder === "number" ? sortOrder : itemCount,
      isAvailable: typeof isAvailable === "boolean" ? isAvailable : true,
      ...(Array.isArray(modifierGroupIds) && modifierGroupIds.length > 0 && {
        modifierGroups: {
          create: (modifierGroupIds as string[]).map((mgId) => ({ modifierGroupId: mgId })),
        },
      }),
    },
    include: {
      category: { select: { id: true, name: true } },
      modifierGroups: { include: { modifierGroup: { select: { id: true, name: true } } } },
    },
  });

  return ok(item, 201);
}
