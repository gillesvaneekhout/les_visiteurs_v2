import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";
import react from "@vitejs/plugin-react";

// =====================================================================
// Vitest config — focuses on UNIT tests for the server-side rule code.
// We don't bundle Next.js or the app shell here; tests target pure
// functions and DB-aware helpers (DB tests will need a Supabase test
// client; out of scope for Wave 1b).
//
// Plugins:
//   - `tsconfigPaths()` honours the `@/*` alias from tsconfig.json so
//     tests can import `@/lib/...` exactly like app code does.
//   - `@vitejs/plugin-react` lets Vitest resolve and transpile `.tsx`
//     modules. The Wave 4b email template lives in a `.tsx` file (per
//     the build brief) — even though the current implementation is a
//     plain string template, keeping the React plugin lets a future
//     author swap to JSX without a config change.
// =====================================================================
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
    globals: false,
  },
});
