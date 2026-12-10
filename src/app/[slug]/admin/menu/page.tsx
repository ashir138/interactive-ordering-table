import MenuManagement from "@/components/admin/menu/MenuManagement";

interface Props {
  params: { slug: string };
}

export function generateMetadata({ params }: Props) {
  return { title: `Menu — ${params.slug} Admin` };
}

export default function MenuPage() {
  return <MenuManagement />;
}
