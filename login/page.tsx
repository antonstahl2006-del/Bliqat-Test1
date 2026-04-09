import { redirect } from "next/navigation";

type LoginRedirectPageProps = {
  searchParams?: Promise<{
    next?: string;
    logout?: string;
  }>;
};

export default async function LoginRedirectPage(props: LoginRedirectPageProps) {
  const searchParams = await props.searchParams;
  const next = searchParams?.next ? `?next=${encodeURIComponent(searchParams.next)}` : "";
  const logout = searchParams?.logout === "1" ? `${next ? "&" : "?"}logout=1` : "";

  redirect(`/logga-in${next}${logout}`);
}
