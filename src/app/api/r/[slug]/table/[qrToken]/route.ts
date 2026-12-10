// Resolves a QR token to table + outlet + restaurant context, plus the full menu.
// Public endpoint — no auth required (customers scan QR codes without logging in).

import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { ok, fail } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: { slug: string; qrToken: string } },
) {
  const { slug, qrToken } = params;

  const table = await prisma.table.findUnique({
    where: { qrToken },
    include: {
      outlet: {
        include: {
          restaurant: {
            select: { id: true, name: true, slug: true, currency: true, theme: true, logoUrl: true },
          },
        },
      },
    },
  });

  if (!table) return fail("This table link is not recognised.", [], 404);
  if (!table.isActive) return fail("This table is currently unavailable.", [], 403);
  if (table.outlet.restaurant.slug !== slug) return fail("Invalid table link.", [], 400);

  const categories = await prisma.menuCategory.findMany({
    where: { restaurantId: table.outlet.restaurant.id, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      items: {
        where: { isAvailable: true },
        orderBy: { sortOrder: "asc" },
        include: {
          modifierGroups: {
            include: {
              modifierGroup: {
                include: { modifiers: { where: { isAvailable: true }, orderBy: { sortOrder: "asc" } } },
              },
            },
          },
        },
      },
    },
  });

  // Flatten MenuItemModifierGroup join so items have modifierGroups[] directly
  const flatCategories = categories.map((cat) => ({
    ...cat,
    items: cat.items.map((item) => ({
      ...item,
      modifierGroups: item.modifierGroups.map((link) => link.modifierGroup),
    })),
  }));

  return ok({
    table: { id: table.id, number: table.number, label: table.label, isActive: table.isActive },
    outlet: { id: table.outlet.id, name: table.outlet.name, autoConfirmOrders: table.outlet.autoConfirmOrders },
    restaurant: table.outlet.restaurant,
    categories: flatCategories,
  });
}
