import { redirect } from "next/navigation";

interface Props {
  params: { slug: string };
}

export default function SlugAdminPage({ params }: Props) {
  redirect(`/${params.slug}/admin/overview`);
}
