import { QuoteUnderlagEntryView } from "@/components/quote/quote-underlag-entry-view";

export default async function QuoteInputPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteUnderlagEntryView projectId={id} />;
}
