// Lighthouse CI — mobile profile (primary performance gate, #39).
//
// Routes are the guest-first core journeys plus the newest public page.
// Budgets are ratchets derived from the measured baseline recorded in
// docs/PERFORMANCE_BUDGETS.md (2026-12-30, local production build,
// median of 3 runs). Tighten as the baseline improves; never loosen
// without recorded evidence. Lab evidence only — not field Core Web
// Vitals. The gate is live only once the ci.yml paste lands (see
// docs/PERFORMANCE_BUDGETS.md, "CI wiring").
const baseUrl = process.env.LIGHTHOUSE_BASE_URL ?? "http://127.0.0.1:3100";

module.exports = {
  ci: {
    collect: {
      startServerCommand: "bun run start -- --port 3100",
      startServerReadyPattern: "Ready",
      startServerReadyTimeout: 120_000,
      url: [
        `${baseUrl}/`,
        `${baseUrl}/quran`,
        `${baseUrl}/surah/1`,
        `${baseUrl}/about/sources-and-attributions`,
      ],
      numberOfRuns: 3,
      settings: {
        chromeFlags: "--no-sandbox --disable-gpu",
      },
    },
    assert: {
      // Median aggregation is the lhci default; a severe single-run
      // outlier still shows in the uploaded reports.
      assertMatrix: [
        {
          matchingUrlPattern: ".*",
          assertions: {
            // Baseline medians 77–83; issue target is 85 (warn-level
            // tracking is in docs/PERFORMANCE_BUDGETS.md). Error floor
            // sits below the worst median with headroom for runner noise.
            "categories:performance": ["error", { minScore: 0.7 }],
            // Baseline 100 on every route; issue floors kept as errors.
            "categories:accessibility": ["error", { minScore: 0.95 }],
            "categories:best-practices": ["error", { minScore: 0.9 }],
            "categories:seo": ["error", { minScore: 0.95 }],
            // Issue budget; baseline medians 1.2–1.5s.
            "largest-contentful-paint": [
              "error",
              { maxNumericValue: 2500, aggregationMethod: "median" },
            ],
            // Baseline medians 535–1150ms on a slow local VM (lab CPU
            // throttling makes TBT the noisiest metric here). Issue
            // target 200ms is not met yet; error ceiling catches a
            // major regression, warn level tracks the trend.
            "total-blocking-time": ["warn", { maxNumericValue: 600, aggregationMethod: "median" }],
            // Worst baseline median 631KiB (homepage).
            "total-byte-weight": [
              "error",
              { maxNumericValue: 921_600, aggregationMethod: "median" },
            ],
          },
        },
        {
          // Core reader routes: baseline CLS 0.000, issue budget is an
          // error gate here.
          matchingUrlPattern: "/$|/quran$|/surah/1$",
          assertions: {
            "cumulative-layout-shift": [
              "error",
              { maxNumericValue: 0.1, aggregationMethod: "median" },
            ],
            "total-blocking-time": [
              "error",
              { maxNumericValue: 1600, aggregationMethod: "median" },
            ],
          },
        },
        {
          // Attributions page baseline CLS median 0.167 — a real layout
          // shift to fix, tracked in docs/PERFORMANCE_BUDGETS.md. Warn
          // at the issue budget, error above the measured baseline so
          // it cannot silently get worse.
          matchingUrlPattern: "/about/sources-and-attributions$",
          assertions: {
            "cumulative-layout-shift": [
              "warn",
              { maxNumericValue: 0.1, aggregationMethod: "median" },
            ],
          },
        },
        {
          matchingUrlPattern: "/about/sources-and-attributions$",
          assertions: {
            "cumulative-layout-shift": [
              "error",
              { maxNumericValue: 0.2, aggregationMethod: "median" },
            ],
            "total-blocking-time": [
              "error",
              { maxNumericValue: 1600, aggregationMethod: "median" },
            ],
          },
        },
      ],
    },
    upload: {
      target: "filesystem",
      outputDir: ".lighthouseci/mobile",
    },
  },
};
