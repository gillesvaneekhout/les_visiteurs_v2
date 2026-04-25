import { createBrowserClient } from "@supabase/ssr";

/**
 * Supabase client for use in Client Components ("use client").
 *
 * Reads NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY at call
 * time so we can ship the scaffold before keys exist — the build won't fail,
 * only the call will (with a friendly error) once you start fetching.
 *
 * Usage:
 *   "use client";
 *   import { createSupabaseBrowserClient } from "@/lib/supabase/client";
 *   const supabase = createSupabaseBrowserClient();
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anon) {
    throw new Error(
      "Supabase env not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local. See .env.local.example."
    );
  }

  return createBrowserClient(url, anon);
}

/** Quick check — useful for guarding UI when keys aren't set yet (Wave 0). */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
