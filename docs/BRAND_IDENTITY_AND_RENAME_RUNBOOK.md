# Brand Identity Audit & Rename Runbook

- **Related issue:** #95
- **Parent governance issue:** #20
- **Decision record:** [ADR-011](decisions/ADR-011-central-product-identity-and-renameability.md)

## 1. Authoritative Identity Architecture

- **Public product identity & canonical domain:** [apps/web/src/lib/site/site-identity.ts](../apps/web/src/lib/site/site-identity.ts) (re-exported by [apps/web/src/lib/site/site-config.ts](../apps/web/src/lib/site/site-config.ts)).
  - Holds `siteConfig` (`name`, `shortName`, `compactName`, `tagline`, `description`, `shortDescription`, `defaultUrl`, `appId`, `locale`, `ogLocale`, `ogImage`), `siteDomain`, `buildContactEmail()`, `resolveSiteUrl()`, and `siteUrl`.
- **Legal operator identity:** [apps/web/src/lib/site/legal-config.ts](../apps/web/src/lib/site/legal-config.ts).
  - Kept separate from product branding (`entityName`, `jurisdiction`, `lastUpdated`).
  - Purpose-specific contact addresses (`supportEmail`, `privacyEmail`, `generalEmail`, `careersEmail`) are derived from `siteDomain` via `buildContactEmail(...)`.
- **Automated regression guard:** [apps/web/src/lib/governance/brand-audit.test.ts](../apps/web/src/lib/governance/brand-audit.test.ts) runs in `bun run test` and fails if any user-facing brand name, canonical domain, or tagline literal is introduced in `apps/web/src` outside central config.

## 2. Source Audit Report (Intentional Remaining Occurrences)

Per ADR-011, a product rename must **not** mechanically rename technical identifiers, legal operator names, or historical records. The following occurrences outside `site-identity.ts` / `site-config.ts` are intentional:

| Location | Occurrence | Why it is allowed |
|---|---|---|
| `apps/web/public/offline.html` | `Qiraat Hub` in `<title>` and `<p>` | Static HTML fallback served directly by `sw.js` when offline; cannot import TypeScript at runtime. Update manually during a rebrand (see Runbook). |
| `apps/web/public/sw.js` | `qiraathub-public-<release version>`, `X-Qiraathub-Cache`, `qiraathub-` cache prefix | Service-worker cache/header technical identifiers; changing them is a cache-migration concern, not branding. |
| `apps/web/src/components/quran/ReaderPreferences.tsx` | `qiraathub-reader-preferences-v1`, `qiraathub-reader-preferences-change` | Browser `localStorage` key and custom DOM event name; renaming would silently drop existing users' local reader preferences. |
| `apps/web/src/lib/auth/account-export.ts` | `qiraathub-account-export-v1`, `qiraathub-export-*.json` | Stable export schema identifier and download filename prefix. |
| `apps/web/src/lib/site/announcement-config.ts`, `AnnouncementBanner.tsx` | `qiraathub:announcement-dismissed` | Browser storage key and DOM event prefix. |
| `apps/web/src/lib/offline/repository.ts` | `qiraathub-offline-v1` | IndexedDB database name; renaming would orphan existing offline caches. |
| `apps/web/src/app/actions/contact.ts` | `"qiraathub-contact"` fallback salt | Default rate-limit hash salt when `CONTACT_HASH_SALT` is unset. |
| `packages/*/package.json`, `apps/web/package.json`, `tsconfig*`, imports | `@qiraathub/*` | Internal npm/workspace package scope and TypeScript path aliases. |
| `apps/web/wrangler.jsonc` | `qiraathub-website` | Cloudflare Worker service/project identifier. |
| `apps/web/e2e/home.spec.ts`, `*.test.ts(x)` | Test assertions & synthetic URLs | Tests verifying rendered output (`siteConfig.name`, `siteConfig.tagline`) or `resolveSiteUrl` / Turnstile / OAuth helpers. |
| `docs/`, `.junie/`, `README.md` | Documentation & historical ADRs/plans | Historical decision records and project documentation. |

## 3. Rename Runbook

### A. Code & Repository Changes
1. **Update central identity:** Edit `siteConfig` in [apps/web/src/lib/site/site-identity.ts](../apps/web/src/lib/site/site-identity.ts) (`name`, `shortName`, `compactName`, `tagline`, `description`, `shortDescription`, `defaultUrl`).
   - All Next.js page metadata, Open Graph/Twitter tags, PWA manifest, header/footer, support copy, and derived `legalConfig` emails update automatically.
2. **Update static offline fallback:** Edit [apps/web/public/offline.html](../apps/web/public/offline.html) to match the new `siteConfig.name`.
3. **Regenerate brand visual assets:**
   - Update SVG/icon source and re-run `bun run generate:pwa-icons` for `apps/web/public/icons/*`.
   - Replace `apps/web/public/og-image.png` (1200×630).
4. **Update environment & test expectations:**
   - Update `NEXT_PUBLIC_APP_URL` in deployment variables and `.env.example` if needed.
   - Update `apps/web/e2e/home.spec.ts` and `apps/web/src/components/site/site-shell.test.tsx` if they assert the previous display name/tagline.
5. **Run full verification:** `bun run typecheck`, `bun run lint`, `bun run test`, `bun run test:e2e`, `bun run build`.

### B. External Service & Governance Steps (Cannot Be Automated)
1. **DNS & Domain Registration:** Register the new domain and configure DNS records.
2. **Cloudflare Workers:** Bind the new custom domain / routes to the Worker, update `NEXT_PUBLIC_APP_URL` build variable, and update Cloudflare Turnstile allowed hostnames.
3. **Transactional Email:** Configure sending domain, SPF, DKIM, and DMARC for the new domain in the email provider (e.g., Resend) and create/forward the purpose-specific addresses (`support@`, `privacy@`, `hello@`, `careers@`).
4. **Supabase Auth:** Update Site URL, Redirect URLs (`/auth/callback`, `/reset-password`), and email templates in Supabase Auth settings.
5. **OAuth Providers (if enabled):** Update app display name, homepage URL, and authorized redirect URIs in Google / Microsoft / Facebook developer consoles.
6. **Legal & Policy Review:** Confirm `legalConfig.entityName` remains accurate, update `legalConfig.lastUpdated`, and review Privacy/Terms/Cookies pages for any domain/branding references.
7. **Social & External Accounts:** Update GitHub organization/repo descriptions, social profiles, and any external sponsorship/listing links.
