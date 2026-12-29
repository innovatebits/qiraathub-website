# Performance budgets (Lighthouse CI)

Lighthouse CI gates representative guest routes against version-controlled
budgets (#39). This is **lab evidence** from a local production build — not
field Core Web Vitals, and not a measurement of the deployed Cloudflare
Worker. Field/RUM measurement remains a separate privacy/cost decision.

## Routes and profiles

| Profile | Config                              | Routes                                                       |
| ------- | ----------------------------------- | ------------------------------------------------------------ |
| Mobile  | `apps/web/lighthouserc.cjs`         | `/`, `/quran`, `/surah/1`, `/about/sources-and-attributions` |
| Desktop | `apps/web/lighthouserc.desktop.cjs` | `/`                                                          |

Mobile is the primary gate; desktop homepage is a secondary signal kept
small to bound CI minutes. Each route runs 3 times; assertions use the
median. Reports (HTML + JSON) are written to `apps/web/.lighthouseci/` and
uploaded as CI artifacts.

## Measured baseline (2026-12-30)

Local production build (`next build`, default all-on flags, empty Supabase
env, `NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100`), median of 3 runs,
@lhci/cli 0.18.0. The local VM is slower than a GitHub runner, so treat
absolute lab timings as a floor, not a prediction.

Mobile:

| Route                             | Perf | A11y | Best practices | SEO | LCP    | CLS   | TBT    | Byte weight |
| --------------------------------- | ---- | ---- | -------------- | --- | ------ | ----- | ------ | ----------- |
| `/`                               | 83   | 100  | 100            | 100 | 1274ms | 0.000 | 680ms  | 631KiB      |
| `/quran`                          | 77   | 100  | 100            | 100 | 1235ms | 0.000 | 1150ms | 603KiB      |
| `/surah/1`                        | 79   | 100  | 100            | 100 | 1465ms | 0.000 | 962ms  | 481KiB      |
| `/about/sources-and-attributions` | 79   | 100  | 100            | 100 | 1218ms | 0.167 | 535ms  | 384KiB      |

Desktop `/`: performance 91, accessibility 100, best practices 100, SEO
100, LCP ~1.1s, CLS 0.151, TBT 84ms, byte weight 861KiB.

## Budgets and known gaps

Budgets are ratchets from the baseline above, set in the two config files.
Where the baseline already meets the #39 target, the target is the error
gate (accessibility ≥ 0.95, best practices ≥ 0.90, SEO ≥ 0.95, LCP ≤
2.5s, CLS ≤ 0.1 on core mobile routes). Where it does not, the error gate
sits just above the measured baseline so regressions fail, with a
warn-level assertion at the target where lhci allows both:

- **Mobile performance** baseline 77–83 vs target 85: error floor 0.70.
- **Mobile TBT** baseline 535–1150ms vs target 200ms: warn at 600ms,
  error at 1600ms. TBT under lab CPU throttling is the noisiest metric
  here; re-baseline on the GitHub runner after the first CI runs and
  tighten.
- **CLS** on `/about/sources-and-attributions` (0.167 mobile) and desktop
  `/` (0.151) exceeds the 0.1 budget: warn at 0.1, error at 0.2. Fixing
  the layout shift is follow-up work; the gate prevents it worsening.
- **Total byte weight** error ceilings: 900KiB mobile, 1100KiB desktop
  (worst baseline medians 631KiB / 861KiB).

Tighten budgets as baselines improve. Loosening a budget requires recorded
evidence (new baseline table + rationale) in the PR that changes it.

## Run locally

```bash
bun install --frozen-lockfile
NEXT_PUBLIC_APP_URL=http://127.0.0.1:3100 \
NEXT_PUBLIC_SUPABASE_URL= NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY= \
  bun run build
bun run test:lighthouse
```

`test:lighthouse` runs both profiles against the existing production
build, starting its own server on port 3100. It needs a Chrome/Chromium
binary: lhci finds a system Chrome, or set `CHROME_PATH` (for example to
the Playwright Chromium under `~/.cache/ms-playwright/`). On Windows, set
the environment variables in PowerShell before the build instead of using
the inline form.

## CI wiring

The `lighthouse` job in `.github/workflows/ci.yml` is a separate job so it
runs in parallel with `checks`/`account-e2e`/`rls` on pushes and pull
requests. It is skipped when ci.yml is invoked as a reusable workflow by
Deploy's verify gate (via the `run_lighthouse` workflow_call input,
default `false`; direct push/PR runs have no inputs and always run it), so
the production gate does not pay Lighthouse time/flake twice — the same
commit already passed Lighthouse in push CI before it can be merged and
deployed.

Workflow files cannot be pushed through the GitHub connector, so this gate
goes live only when the updated `ci.yml` is pasted to `main` by the owner
**after** the config/scripts PR merges (pasting first would run Lighthouse
without its config). The same paste makes the dependency audit step
blocking by removing its `continue-on-error`. Until that paste lands and a
run passes, do not claim the Lighthouse gate is live.
