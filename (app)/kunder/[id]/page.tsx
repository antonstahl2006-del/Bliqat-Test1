import { CustomerDetailPageView } from "@/components/customers/customer-detail-page-view";

export default async function KundDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <CustomerDetailPageView customerId={decodeURIComponent(id)} />;
}
