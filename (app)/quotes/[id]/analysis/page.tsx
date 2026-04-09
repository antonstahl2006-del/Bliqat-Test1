import { QuoteAnalysisView } from "@/components/ai/quote-analysis-view";

export default async function QuoteAnalysisPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteAnalysisView projectId={id} />;
}
