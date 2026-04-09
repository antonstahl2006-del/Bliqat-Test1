import { QuoteExportView } from "@/components/quote/quote-export-view";

export default async function QuoteExportPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteExportView projectId={id} />;
}
