import { QuoteEditorView } from "@/components/quote/quote-editor-view";

export default async function QuoteEditorPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <QuoteEditorView projectId={id} />;
}
