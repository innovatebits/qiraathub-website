import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = [
  ...nextVitals,
  ...nextTs,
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
