import tseslint from "typescript-eslint";

/**
 * Shared ESLint config for the workspace packages and root scripts
 * (Phase 1: every package lints, not only apps/web). apps/web keeps its
 * Next.js config in apps/web/eslint.config.mjs.
 *
 * Package boundaries (Phase 3B, ADR-028) are enforced here and in the web
 * config: the three surviving packages are leaves — none may import
 * another `@qiraathub/*` package — and consumers may only use declared
 * package entrypoints, never deep `src/` paths or the retired
 * `@qiraathub/quran` / `@qiraathub/ui` stubs.
 */
const RETIRED_PACKAGES = {
  group: ["@qiraathub/quran", "@qiraathub/quran/**", "@qiraathub/ui", "@qiraathub/ui/**"],
  message:
    "Retired in Phase 3B (ADR-028): contracts live in @qiraathub/shared, UI primitives in apps/web/src/components/ui.",
};
const DEEP_IMPORTS = {
  group: ["@qiraathub/*/src/**", "**/packages/*/src/**"],
  message: "Import a package through its declared entrypoints, not its src/ internals (ADR-028).",
};
const LEAF_PACKAGE = {
  group: ["@qiraathub/**"],
  message:
    "Leaf package (ADR-028): packages must not import other @qiraathub/* packages; apps/web and scripts compose them.",
};

export default tseslint.config(
  {
    ignores: ["**/node_modules/**", "**/coverage/**", "**/.turbo/**"],
  },
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // Packages lint from their own directory (`eslint src --config
    // ../../eslint.config.mjs`), so match both invocation styles.
    files: ["packages/**/*.{ts,tsx}", "src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [LEAF_PACKAGE] }],
    },
  },
  {
    files: ["scripts/**/*.{ts,mjs}"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [RETIRED_PACKAGES, DEEP_IMPORTS] }],
    },
  },
);
