import { WorkOrderDetailView } from "@/components/work-orders/work-order-detail-view";

export default async function OffertarendeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <WorkOrderDetailView projectId={id} />;
}
