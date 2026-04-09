import { QuoteInputView } from "@/components/quote/quote-input-view";

export default async function QuoteWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteInputView projectId={id} />;
}
