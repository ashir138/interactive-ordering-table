import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import OrderingExperience from "@/components/ordering/OrderingExperience";
import type { RestaurantTheme, TableContext } from "@/types";

interface Props {
  params: { slug: string; qrToken: string };
}

export function generateMetadata() {
  return { title: `Table Ordering` };
}

export default async function TablePage({ params }: Props) {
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

  if (!table || table.outlet.restaurant.slug !== slug || !table.isActive) {
    return notFound();
  }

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

  const flatCategories = categories.map((cat) => ({
    ...cat,
    items: cat.items.map((item) => ({
      ...item,
      modifierGroups: item.modifierGroups.map((link) => link.modifierGroup),
    })),
  }));

  const context: TableContext = {
    table: { id: table.id, number: table.number, label: table.label, isActive: table.isActive },
    outlet: { id: table.outlet.id, name: table.outlet.name, autoConfirmOrders: table.outlet.autoConfirmOrders },
    restaurant: table.outlet.restaurant as unknown as TableContext["restaurant"],
    categories: flatCategories as unknown as TableContext["categories"],
  };

  const theme = table.outlet.restaurant.theme as RestaurantTheme | null;
  const primaryColor = theme?.primaryColor ?? "24 95% 53%";
  const accentColor = theme?.accentColor ?? "42 92% 62%";

  return (
    <>
      <style>{`:root { --primary: ${primaryColor}; --accent: ${accentColor}; }`}</style>
      <OrderingExperience context={context} />
    </>
  );
}
