import { InvoiceWorkspaceView } from "@/components/invoice/invoice-workspace-view";

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <InvoiceWorkspaceView projectId={id} />;
}
