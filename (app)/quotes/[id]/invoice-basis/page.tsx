import { InvoiceBasisView } from "@/components/invoice/invoice-basis-view";

export default async function InvoiceBasisPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <InvoiceBasisView projectId={id} />;
}
