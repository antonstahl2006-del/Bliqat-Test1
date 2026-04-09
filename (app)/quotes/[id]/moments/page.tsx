import { QuoteMomentsView } from "@/components/quote/quote-moments-view";

export default async function QuoteMomentsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <QuoteMomentsView projectId={id} />;
}
