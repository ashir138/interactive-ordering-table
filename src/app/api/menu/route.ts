import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";

export const dynamic = "force-dynamic";

// Public menu endpoint used by the customer ordering UI.
// Returns active categories with their available items, ordered by sortOrder.
// Requires ?slug=restaurant-slug query param (or restaurantId for internal use).
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const slug = searchParams.get("slug");
  const restaurantId = searchParams.get("restaurantId");

  if (!slug && !restaurantId) {
    return fail("slug or restaurantId query param required", [], 400);
  }

  try {
    const restaurant = slug
      ? await prisma.restaurant.findUnique({ where: { slug }, select: { id: true } })
      : await prisma.restaurant.findUnique({ where: { id: restaurantId! }, select: { id: true } });

    if (!restaurant) return fail("Restaurant not found", [], 404);

    const categories = await prisma.menuCategory.findMany({
      where: { restaurantId: restaurant.id, isActive: true },
      orderBy: { sortOrder: "asc" },
      include: {
        items: {
          where: { isAvailable: true },
          orderBy: { sortOrder: "asc" },
          include: {
            modifierGroups: {
              include: {
                modifierGroup: {
                  include: {
                    modifiers: {
                      where: { isAvailable: true },
                      orderBy: { sortOrder: "asc" },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    // Flatten modifier groups onto items for a clean client shape
    const shaped = categories.map((cat) => ({
      ...cat,
      items: cat.items.map((item) => ({
        ...item,
        modifierGroups: item.modifierGroups.map((link) => link.modifierGroup),
      })),
    }));

    return ok(shaped);
  } catch (err) {
    console.error("[/api/menu] error:", err);
    return fail("Failed to load menu", [], 500);
  }
}
