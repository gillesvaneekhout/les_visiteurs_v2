/**
 * HomeRouter — branches between SoloHome (no compagnie) and
 * CompagnieHome (in a compagnie).
 *
 * Wave 2b. Lifted out of app/page.tsx so the server component stays
 * thin (auth gate only) and the client logic — which has to wait on
 * useCompagnie() before deciding which screen to mount — lives here.
 *
 * Why a client wrapper instead of branching server-side?
 *   The compagnie endpoint requires the user's cookie to read their
 *   compagnie, and we want TanStack Query's cache to hydrate the
 *   sub-components without re-fetching. Doing the branch on the
 *   client also means realtime + cache invalidations flip the home
 *   screen instantly when the user creates or leaves a compagnie.
 */

"use client";

import { useCompagnie } from "@/lib/hooks/useCompagnie";

import { CompagnieHome } from "./CompagnieHome";
import { SoloHome } from "./SoloHome";

export function HomeRouter() {
  const { data, isLoading } = useCompagnie();

  // Initial mount — wait for the compagnie query before deciding.
  // We render a tiny loader so the user doesn't see SoloHome flash
  // before we know they're in a compagnie.
  if (isLoading) {
    return (
      <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6">
        <div className="wax-seal opacity-60">⚜</div>
        <p className="text-sm italic text-gr-vellum-dim">
          On allume la chandelle…
        </p>
      </main>
    );
  }

  // No compagnie → solo home (existing screen, untouched).
  if (!data?.compagnie) {
    return <SoloHome />;
  }

  // In a compagnie → render the with-compagnie home.
  return (
    <CompagnieHome
      compagnie={data.compagnie}
      members={data.members}
    />
  );
}
