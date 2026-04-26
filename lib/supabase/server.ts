import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/lib/db.types";

/**
 * Supabase client for use in Server Components, Route Handlers, and Server
 * Actions. Reads cookies via next/headers so the user's session is preserved
 * across server requests.
 *
 * Usage (Server Component):
 *   import { createSupabaseServerClient } from "@/lib/supabase/server";
 *   const supabase = createSupabaseServerClient();
 *   const { data: { user } } = await supabase.auth.getUser();
 */
export function createSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anon) {
    throw new Error(
      "Supabase env not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local. See .env.local.example."
    );
  }

  const cookieStore = cookies();

  // The <Database> generic threads typed query results through every
  // .from(...) call downstream — without it, route handlers fall back
  // to `any` and lose type safety on the Supabase client.
  return createServerClient<Database>(url, anon, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value, ...options });
        } catch {
          // Server Components can't set cookies; the middleware does it instead.
          // Swallowing is the official @supabase/ssr pattern.
        }
      },
      remove(name: string, options: CookieOptions) {
        try {
          cookieStore.set({ name, value: "", ...options });
        } catch {
          // Same as above.
        }
      },
    },
  });
}
