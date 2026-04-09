import { QuoteOfficeIntakeView } from "@/components/quote/quote-office-intake-view";

export default async function QuoteOfficeIntakePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteOfficeIntakeView projectId={id} />;
}
