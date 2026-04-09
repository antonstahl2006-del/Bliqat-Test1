import { OfferTemplateBuilderPageView } from "@/components/settings/offer-template-builder-page-view";

export default async function InstallningarOffertsystemMallPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <OfferTemplateBuilderPageView templateId={id} />;
}
