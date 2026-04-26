import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// =====================================================================
// Vitest config — focuses on UNIT tests for the server-side rule code.
// We don't bundle Next.js or the app shell here; tests target pure
// functions and DB-aware helpers (DB tests will need a Supabase test
// client; out of scope for Wave 1b).
//
// `tsconfigPaths()` honours the `@/*` alias from tsconfig.json so tests
// can import `@/lib/...` exactly like app code does.
// =====================================================================
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
    globals: false,
  },
});
