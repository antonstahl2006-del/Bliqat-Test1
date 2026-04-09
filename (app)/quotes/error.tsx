"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[quotes] Routefel vid rendering av /quotes.", {
      message: error.message,
      digest: error.digest
    });
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-[960px] items-center justify-center px-6 py-10">
      <div className="w-full max-w-[520px] rounded-[1.5rem] border border-border/70 bg-white p-8 shadow-[0_24px_60px_-40px_rgba(58,36,92,0.22)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9788ac]">Bliqat</p>
        <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#301d46]">
          Något gick fel
        </h2>
        <p className="mt-3 text-sm leading-6 text-[#655a76]">
          Det gick inte att öppna offertärendena just nu. Försök igen eller gå tillbaka till
          översikten.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-11 items-center justify-center rounded-[1.15rem] border border-border/70 bg-white px-5 text-sm font-medium text-[#3f3154] transition hover:border-[#d8caef] hover:bg-[#faf7fd]"
          >
            Försök igen
          </button>
          <Link
            href="/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-[1.15rem] bg-primary px-5 text-sm font-medium text-primary-foreground shadow-[0_18px_36px_-24px_rgba(240,130,97,0.6)] transition hover:bg-[#e97856]"
          >
            Till översikten
          </Link>
        </div>
      </div>
    </div>
  );
}
