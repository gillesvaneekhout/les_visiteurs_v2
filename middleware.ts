import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * Root middleware — runs on every request.
 *
 * Currently only refreshes the Supabase session. We'll layer auth gates
 * (e.g. require-login on /app/*, redirect-if-logged-in on /login) here in
 * Wave 1 once the session shape is real.
 */
export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  // Skip Next.js internals and static files
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
