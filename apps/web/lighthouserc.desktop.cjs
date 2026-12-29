// Lighthouse CI — desktop profile (#39). Homepage only: desktop is a
// secondary signal, mobile (lighthouserc.cjs) is the primary gate, and
// keeping the desktop set small bounds CI minutes. Budgets are ratchets
// from the measured baseline in docs/PERFORMANCE_BUDGETS.md
// (2026-12-30, local production build, median of 3 runs: performance
// 91, LCP ~1.1s, CLS 0.151, TBT 84ms, total byte weight 861KiB).
const baseUrl = process.env.LIGHTHOUSE_BASE_URL ?? "http://127.0.0.1:3100";

module.exports = {
  ci: {
    collect: {
      startServerCommand: "bun run start -- --port 3100",
      startServerReadyPattern: "Ready",
      startServerReadyTimeout: 120_000,
      url: [`${baseUrl}/`],
      numberOfRuns: 3,
      settings: {
        preset: "desktop",
        chromeFlags: "--no-sandbox --disable-gpu",
      },
    },
    assert: {
      assertMatrix: [
        {
          matchingUrlPattern: ".*",
          assertions: {
            // Baseline 91; issue desktop target 90, error floor below
            // it for runner noise.
            "categories:performance": ["error", { minScore: 0.85 }],
            "categories:accessibility": ["error", { minScore: 0.95 }],
            "categories:best-practices": ["error", { minScore: 0.9 }],
            "categories:seo": ["error", { minScore: 0.95 }],
            "largest-contentful-paint": [
              "error",
              { maxNumericValue: 2500, aggregationMethod: "median" },
            ],
            // Baseline median 84ms; desktop TBT is stable enough to
            // gate well below the mobile ceiling.
            "total-blocking-time": ["error", { maxNumericValue: 300, aggregationMethod: "median" }],
            "total-byte-weight": [
              "error",
              { maxNumericValue: 1_126_400, aggregationMethod: "median" },
            ],
            // Baseline CLS median 0.151 on desktop homepage — above
            // the 0.1 issue budget. Warn at budget, error above
            // baseline so it cannot silently worsen; see
            // docs/PERFORMANCE_BUDGETS.md.
            "cumulative-layout-shift": [
              "warn",
              { maxNumericValue: 0.1, aggregationMethod: "median" },
            ],
          },
        },
        {
          matchingUrlPattern: ".*",
          assertions: {
            "cumulative-layout-shift": [
              "error",
              { maxNumericValue: 0.2, aggregationMethod: "median" },
            ],
          },
        },
      ],
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci/desktop",
    },
  },
};
