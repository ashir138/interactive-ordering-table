import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";
import { requireRole, isAuthError } from "@/lib/route-auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  const categories = await prisma.menuCategory.findMany({
    where: { restaurantId: auth.restaurantId },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { items: true } } },
  });

  return ok(categories);
}

export async function POST(req: NextRequest) {
  const auth = requireRole(req, "OWNER", "MANAGER");
  if (isAuthError(auth)) return auth;

  let body: unknown;
  try { body = await req.json(); } catch { return fail("Invalid JSON body"); }

  const { name, description, imageUrl, sortOrder, isActive, isBuilderStep, displayMode, minItems, maxItems } =
    body as Record<string, unknown>;

  if (!name || typeof name !== "string" || name.trim().length < 1)
    return fail("Category name is required");

  const count = await prisma.menuCategory.count({ where: { restaurantId: auth.restaurantId } });

  const category = await prisma.menuCategory.create({
    data: {
      restaurantId: auth.restaurantId,
      name: (name as string).trim(),
      description: typeof description === "string" ? description.trim() || null : null,
      imageUrl: typeof imageUrl === "string" ? imageUrl.trim() || null : null,
      sortOrder: typeof sortOrder === "number" ? sortOrder : count,
      isActive: typeof isActive === "boolean" ? isActive : true,
      isBuilderStep: typeof isBuilderStep === "boolean" ? isBuilderStep : false,
      displayMode: typeof displayMode === "string" ? displayMode : "grid",
      minItems: typeof minItems === "number" ? minItems : 0,
      maxItems: typeof maxItems === "number" ? maxItems : null,
    },
  });

  return ok(category, 201);
}
