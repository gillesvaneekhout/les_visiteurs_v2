"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/**
 * Client-side providers — wraps the whole tree below the root layout.
 *
 * Wave 0 includes only TanStack Query (server-state cache). Zustand stores
 * are colocated with their feature (e.g. lib/stores/session-store.ts in
 * Wave 1) and don't need a Provider since Zustand uses module-level state.
 *
 * The `useState(() => new QueryClient())` pattern keeps a single client
 * instance per page load — important so cache survives across rerenders.
 */
export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Sensible defaults for a small app:
            // - 1 minute stale time so the daily ration doesn't refetch on every nav
            // - retry once on failure (server may be cold-starting on Vercel)
            staleTime: 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
