import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

/**
 * GET /api/health — liveness + config check.
 *
 * Useful as a Vercel deploy verification step and as a quick way to
 * confirm env vars made it through. Doesn't hit Supabase, just reports
 * whether the keys are loaded.
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    supabase_configured: isSupabaseConfigured(),
    node: process.version,
  });
}
