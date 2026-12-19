import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Mirrors the "@/*" path alias from tsconfig.json so server actions and routes that import
// "@/lib/..." can be exercised directly in unit/integration tests.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // The real package throws outside React Server Components; unit tests
      // import server modules directly. Next builds resolve it normally.
      "server-only": fileURLToPath(new URL("./src/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    // Coverage instrumentation (Phase 1 gate, `vitest run src --coverage`)
    // slows module loading enough that the default 5s timeout flakes on
    // import-heavy tests; 15s keeps the gate honest without masking hangs.
    testTimeout: 15000,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/**/*.d.ts"],
      // Phase 1 floor originally measured 2026-12-19 (Vitest 3) at
      // statements/lines 60.58%, branches 81.07%, functions 68.27%.
      // Re-baselined 2026-12-20 for Vitest 4 (security update): its
      // AST-aware coverage remapping counts branches/functions more
      // strictly, measuring statements 55.86%, branches 50.19%,
      // functions 49.67%, lines 56.97% for the same 107 files / 653
      // tests. Floor set slightly below the new measurement; ratchet
      // up as coverage improves.
      thresholds: {
        statements: 53,
        branches: 47,
        functions: 47,
        lines: 54,
      },
    },
  },
});
