import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/db.types";

/**
 * Service-role Supabase client for SERVER-SIDE operations that need to
 * bypass Row-Level Security.
 *
 * When to use this
 *   - Cron-job code that writes rations on behalf of all users.
 *   - Admin endpoints that backfill data.
 *   - Anywhere a user's own RLS-policied client wouldn't have access AND
 *     the operation is being authorised by application-level logic
 *     (not by `auth.uid()`).
 *
 * When NOT to use this
 *   - Anywhere on the client. EVER.
 *   - Inside a regular API route serving a logged-in user's request —
 *     prefer the cookie-aware client from `@/lib/supabase/server` so
 *     RLS still applies.
 *
 * The service-role key is in `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`.
 * It is NOT prefixed with `NEXT_PUBLIC_` and must never be exposed to
 * the browser bundle.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Supabase admin env not configured. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local."
    );
  }

  return createClient<Database>(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
