import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
  {
    // Package boundaries (Phase 3B, ADR-028): declared entrypoints only,
    // never deep src/ paths or the retired @qiraathub/quran / @qiraathub/ui.
    files: ["src/**/*.{ts,tsx}", "e2e*/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@qiraathub/quran",
                "@qiraathub/quran/**",
                "@qiraathub/ui",
                "@qiraathub/ui/**",
              ],
              message:
                "Retired in Phase 3B (ADR-028): contracts live in @qiraathub/shared, UI primitives in src/components/ui.",
            },
            {
              group: ["@qiraathub/*/src/**", "**/packages/*/src/**"],
              message:
                "Import a package through its declared entrypoints, not its src/ internals (ADR-028).",
            },
          ],
        },
      ],
    },
  },
  {
    ignores: [
      ".next/**",
      ".next-playwright/**",
      ".next-playwright-enabled/**",
      ".next-playwright-account/**",
      ".next-playwright-offline/**",
      ".next-playwright-reader/**",
      ".next-playwright-reader-v2/**",
      ".next-preview/**",
      ".open-next/**",
      ".wrangler/**",
      "node_modules/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
      "coverage/**",
    ],
  },
];

export default eslintConfig;
