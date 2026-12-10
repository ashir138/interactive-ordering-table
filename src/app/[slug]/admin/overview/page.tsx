import OverviewDashboard from "@/components/admin/OverviewDashboard";
interface Props { params: { slug: string } }
export function generateMetadata() { return { title: "Overview — Admin" }; }
export default function OverviewPage({ params }: Props) {
  return <OverviewDashboard slug={params.slug} />;
}
