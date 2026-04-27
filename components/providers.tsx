"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { HeartbeatPing } from "@/components/HeartbeatPing";

/**
 * Client-side providers — wraps the whole tree below the root layout.
 *
 * Wave 0: TanStack Query for server state.
 * Wave 1b: + Sonner Toaster for non-modal notifications (auth flow etc.)
 *
 * Zustand stores live module-level (no Provider needed) — colocated with
 * their feature: lib/stores/session-store.ts and onboarding-store.ts.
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

  return (
    <QueryClientProvider client={queryClient}>
      {/* HeartbeatPing — Wave 7g. Single global mount that fires
          the presence heartbeat (POST /api/heartbeat) every 60s
          when the user is authed. No-op for unauthenticated pages
          (/login, /auth/callback) because useProfile won't resolve
          to a profile there. */}
      <HeartbeatPing />
      {children}
      {/*
        Sonner Toaster — Wave 1b uses this for auth feedback (magic-link
        sent, callback errors, profile saved). Theme="dark" matches our
        candle-lit aesthetic; richColors gives green/red hints when we
        call toast.success / toast.error.
      */}
      <Toaster
        theme="dark"
        position="top-center"
        richColors
        toastOptions={{
          // Match the brand: small radius, gold-edge feel.
          style: {
            background: "#1A130A",
            color: "#E8D7A6",
            border: "1px solid rgba(233,185,73,0.32)",
            borderRadius: "2px",
          },
        }}
      />
    </QueryClientProvider>
  );
}
