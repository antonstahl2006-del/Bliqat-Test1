import type { ReactNode } from "react";
import { headers } from "next/headers";
import { AuthGate } from "@/components/auth/auth-gate";
import { AppShell } from "@/components/layout/app-shell";
import { readAuthSessionFromCookieHeader } from "@/services/auth/auth-session";

export default async function AuthenticatedLayout({ children }: { children: ReactNode }) {
  const requestHeaders = await headers();
  const initialAuthenticatedUser = readAuthSessionFromCookieHeader(
    requestHeaders.get("cookie"),
  );

  return (
    <AppShell initialAuthenticatedUser={initialAuthenticatedUser}>
      <AuthGate initialAuthenticatedUser={initialAuthenticatedUser}>
        {children}
      </AuthGate>
    </AppShell>
  );
}
