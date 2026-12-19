import { defineConfig } from "vitest/config";

// Phase 1 coverage gate: `vitest run --coverage` enforces the floor below.
// Measured 2026-12-19: 100% statements/lines. Floor set below that so a
// small new helper without tests is caught by review, not by a cliff.
export default defineConfig({
  test: {
    testTimeout: 15000,
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "json-summary"],
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.test.ts"],
      thresholds: {
        statements: 90,
        branches: 90,
        functions: 90,
        lines: 90,
      },
    },
  },
});
