import { redirect } from "next/navigation";

type RegisterRedirectPageProps = {
  searchParams?: Promise<{
    next?: string;
  }>;
};

export default async function RegisterRedirectPage(props: RegisterRedirectPageProps) {
  const searchParams = await props.searchParams;
  const next = searchParams?.next ? `?next=${encodeURIComponent(searchParams.next)}` : "";

  redirect(`/registrera-konto${next}`);
}
