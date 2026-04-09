import { QuoteIntakeChoiceView } from "@/components/quote/quote-intake-choice-view";

export default async function QuoteIntakeChoicePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteIntakeChoiceView projectId={id} />;
}
