import tseslint from "typescript-eslint";

/**
 * Shared ESLint config for the workspace packages and root scripts
 * (Phase 1: every package lints, not only apps/web). apps/web keeps its
 * Next.js config in apps/web/eslint.config.mjs.
 */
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
);
