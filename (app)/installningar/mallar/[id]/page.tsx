import { redirect } from "next/navigation";

export default async function InstallningarMallPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  redirect(`/installningar/offertsystem/mallar/${id}`);
}
