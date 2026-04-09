import { DocumentDetailPageView } from "@/components/documents/document-detail-page-view";

export default async function DokumentDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <DocumentDetailPageView projectId={decodeURIComponent(id)} />;
}
