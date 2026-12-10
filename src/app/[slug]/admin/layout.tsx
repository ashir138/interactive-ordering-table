import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import SlugAdminShell from "@/components/admin/SlugAdminShell";

interface Props {
  children: React.ReactNode;
  params: { slug: string };
}

export default async function SlugAdminLayout({ children, params }: Props) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { slug: params.slug },
    select: { id: true, name: true, slug: true, logoUrl: true },
  });

  if (!restaurant) notFound();

  return (
    <SlugAdminShell restaurant={restaurant} slug={params.slug}>
      {children}
    </SlugAdminShell>
  );
}
