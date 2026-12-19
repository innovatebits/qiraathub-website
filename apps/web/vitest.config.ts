import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Mirrors the "@/*" path alias from tsconfig.json so server actions and routes that import
// "@/lib/..." can be exercised directly in unit/integration tests.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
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
      // Phase 1 floor: measured 2026-12-19 at statements/lines 60.58%,
      // branches 81.07%, functions 68.27% (107 files / 653 tests). Floor set
      // slightly below. Ratchet up as coverage improves; do not lower to
      // green a build without recording why in the PR.
      thresholds: {
        statements: 58,
        branches: 78,
        functions: 65,
        lines: 58,
      },
    },
  },
});
