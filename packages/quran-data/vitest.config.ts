import { defineConfig } from "vitest/config";

// Phase 1 coverage gate: `vitest run --coverage` enforces the floor below.
// Measured 2026-12-19: statements/lines 92.59%, branches 86.75%, functions
// 93.2% (25 files / 281 tests). Floor set slightly below; ratchet up.
export default defineConfig({
  test: {
    testTimeout: 30000,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts", "src/generated/**", "src/data/**"],
      thresholds: {
        statements: 90,
        branches: 84,
        functions: 90,
        lines: 90,
      },
    },
  },
});
