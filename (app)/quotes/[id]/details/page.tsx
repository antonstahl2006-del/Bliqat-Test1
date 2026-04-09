import { QuoteDetailsView } from "@/components/quote/quote-details-view";

export default async function QuoteDetailsPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteDetailsView projectId={id} />;
}
