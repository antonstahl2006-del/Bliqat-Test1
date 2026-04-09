import { notFound, redirect } from "next/navigation";

export default async function QuotePage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (!id?.trim()) {
    notFound();
  }

  redirect(`/quotes/${id}/details`);
}
