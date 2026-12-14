# ADR-006: Voluntary support via in-kind sponsorship and third-party links; no in-app payments

- Status: Proposed — requires product-owner acceptance before the page is enabled
- Related: #31, #40, #59, #71, #93, #208
- Amended: 2026-12-15 to cover in-kind technology sponsorship (see below)

## Context

QiraatHub aims for a near-zero recurring operating cost at launch and defers subscriptions and advertising. The project may wish to explain its costs and provide a way for supporters to contribute voluntarily, without collecting payment data in the application.

## Proposal

An optional /sponsor page, controlled by the pageSponsor flag and off by default, may explain project costs and list verified third-party support links. The application itself does not collect, process or store payment details. Supporter names are displayed only with explicit permission. Empty/unverified configuration produces no payment links or supporter names.

## Amendment (2026-12-15): in-kind technology sponsorship

The operator funds hosting, email, database, domain and related services personally. The /sponsor page now leads with a request for in-kind technology support (hosting/CDN, transactional email, managed database and backups, DNS/security, media delivery, monitoring), and lists what is used today and how a sponsor can help. Offers arrive by email to the public support address; the app collects nothing.

Rules for in-kind sponsors:

- Qiraat Hub stays free for all readers: no paywall, ads or tiers.
- Sponsors have no influence over Quran text, translations, scholarship or reader-facing content.
- Sponsors are named only with written permission, as a thank-you, with no promotion or placement.
- No reader data is shared with sponsors. A provider that processes reader data must be reviewed against the Privacy Policy and listed there as a service provider before it goes live.
- Replacing an existing service (for example Cloudflare or Supabase) with a sponsored equivalent is a platform change and needs its own ADR or an update to ADR-012; it is not authorized by this ADR.
- "In use today" descriptions on the page are derived from the repository and must be re-verified against live accounts by the owner.

The Privacy Policy discloses sponsorship enquiries and sponsor handling when the sponsor page is enabled.

## Alternatives considered

1. In-app payments or subscriptions, which add payment-data, provider, legal and compliance responsibilities.
2. Ads or sponsored placements, which are deferred by product scope and unsuitable for the core Quran-reading experience.
3. No support page, which avoids complexity but provides no transparent explanation of operating costs.
4. Optional third-party links, which minimize application payment handling but still require legal/provider review.

## Rationale

Third-party links are a lower-complexity proposal that keeps Quran access independent of fundraising and payment systems.

## Consequences and unresolved decisions

- The legal operator, donation provider, tax treatment, jurisdictional obligations and acceptance wording require owner and qualified professional review.
- Do not invent costs, legal status, charity/tax claims or public solicitation language.
- The privacy notice must accurately describe any linked provider.
- No payment provider, account, link, application or public solicitation is authorized by this proposal alone.
- Supersede this ADR if in-app payments or subscriptions are ever introduced.
