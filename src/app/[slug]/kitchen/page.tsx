import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import KitchenBoard from "@/components/kitchen/KitchenBoard";

interface Props {
  params: { slug: string };
}

export function generateMetadata({ params }: Props) {
  return { title: `Kitchen — ${params.slug}` };
}

export default async function KitchenPage({ params }: Props) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { slug: params.slug },
    include: { outlets: { where: { isActive: true }, take: 1 } },
  });

  if (!restaurant) notFound();

  const outlet = restaurant.outlets[0];
  if (!outlet) notFound();

  return (
    <div className="h-screen overflow-hidden bg-void flex flex-col text-cream">
      <KitchenBoard
        restaurantId={restaurant.id}
        restaurantSlug={restaurant.slug}
        autoConfirmOrders={outlet.autoConfirmOrders}
      />
    </div>
  );
}
