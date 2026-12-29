# ADR-018: User-facing provenance, attribution and rights-status presentation

- **Status:** Accepted
- **Decision date:** 2026-12-05
- **Decision owner:** QiraatHub product owner
- **Related:** #9, #13, #74, #94, #112, #116; [ADR-017](ADR-017-product-owner-acceptance-of-audited-mvp-content-sources.md); [QUL and companion-resource provenance audit](../content-governance/QUL_RESOURCE_PROVENANCE_AUDIT.md)

## Context

The provenance audit records internal rights-review metadata, including unknown licences and unreviewed status for some selected source resources. The product owner does not want ordinary learners to see alarming or operational labels such as "unknown licence" or "unverified" in the Quran reader or normal resource-selection experience.

That presentation preference is paired with source attribution, not a licence-cleared claim. ADR-017 accepted the audited sources for MVP engineering use. Product policy records the source and gives source credit rather than treating unresolved licence/re-distribution terms as an automatic feature-enablement blocker.

## Decision

Keep detailed provenance and rights-review state in internal governance records and engineering/admin tooling. Do not automatically expose internal statuses such as `license: null`, `unreviewed`, "unknown" or "unverified" as ordinary user-facing warnings, badges or resource labels.

The normal learner experience should present useful, accurate content information (for example, language, translation/edition name and source/author attribution where appropriate) without exposing internal audit workflow terminology.

This decision does **not** authorize hiding, omitting or weakening any legally required copyright notice, creator credit, licence link, source attribution, change notice or other condition. Required notices must be presented in a readable, accessible and context-appropriate way, including on legal/credits surfaces or adjacent to a resource when the applicable terms require it.

## Safeguards and release rules

1. Internal status is not user-facing copy: do not surface raw rights-review fields directly in the Quran reader, translation selector, transliteration selector or learning UI.
2. Do not misrepresent a resource as licensed, verified, approved or cleared when the evidence does not support that claim. Avoid both false reassurance and unnecessary internal-status warnings.
3. Keep the detailed resource-level evidence, unresolved questions, review state, intended-use matrix and decisions in the private/internal governance workflow.
4. Honour every applicable attribution, notice, link, share-alike, source-offer and change-notice requirement in the actual distribution channel.
5. A clean UI is not a substitute for source attribution. Record source, edition and provider credit in reader, learning or audio surfaces where those resources are presented.
6. Do not alter provenance metadata merely to avoid displaying it. Do not convert unknown/unreviewed states to approved or verified without evidence and the required review.
7. Admin/engineering tooling may show explicit unresolved statuses and actionable remediation details to authorized maintainers.
8. Verify attribution placement, readability, mobile/desktop behavior and Arabic/RTL compatibility before release. Do not overlay or obscure Quran text.

## Alternatives considered

- **Show every internal licence status to learners:** rejected because internal workflow terminology is confusing and does not help a learner understand or use the content.
- **Hide all provenance and attribution information:** rejected because required creator credits, copyright notices and licence conditions must be honoured.
- **Keep internal review state private while presenting purposeful attribution and enforcing rights gates before distribution:** accepted.

## Consequences

- UI work must consume curated display metadata rather than rendering raw rights-review fields.
- #9 owns source provenance and attribution records; #13 owns corpus integrity/provenance validation; #74/#94 own general release evidence and enablement.
- The decision changes presentation policy only. It does not change any resource's licence, rights-review state, legal status, canonical status or release eligibility.
- The decision itself does not change resource licences, rights-review metadata or release eligibility. Application changes implementing the presentation policy are tracked in PR #115.

## Implementation status

- Policy decision recorded and accepted.
- Initial learner UI implementation is present on branch `docs/qul-resource-provenance-audit`: the Quran index source disclosure now lists only the three reader editions; the audio player and study panels no longer render raw rights-review details or unverified attribution notes.
- A server-rendered component test covers the allowlisted source set, source links and absence of internal rights-status terminology.
- The study API now has a strict public response schema that exposes only the source URLs needed by the learner UI; internal rights-review/provenance fields remain in the internal data model. A package test asserts that the serialized public payload contains no rights-review, licence or unresolved-status metadata.
- The former `RightsReviewDetails` learner-facing component and its tests were removed to prevent accidental reuse.
- Latest CI run for PR #115 is pending; do not treat this implementation as validated or merged until it completes.
- Remaining: inspect public route/API/page metadata for leakage, verify attribution obligations and required notice placement, perform desktop/mobile and Arabic/RTL accessibility review, and complete resource/use-specific rights clearance under #9.
- No rights metadata was changed and no resource was legally cleared by these UI changes.

## Dedicated public attribution page — product-owner clarification (2026-12-05)

The public attribution experience will use a **single, dedicated Sources & Attributions page** as the canonical, detailed directory of credits, rather than attempting to fit the full inventory into small reader/selector disclosures.

- Proposed route: `/about/sources-and-attributions` (final route may follow the existing route conventions).
- Link it from the global footer and provide a quiet, discoverable link from relevant reader/learning surfaces.
- Organize entries by resource family: Quran text/script, translations, transliteration, word-by-word resources, tafsir/learning content, Surah/Juz metadata and artwork, audio/recitation, fonts/icons/illustrations, and other third-party assets.
- For each entry, identify the resource/edition, creator/translator/reciter where known, publisher or source project, source link, and the exact required attribution/licence/notice text and links where established.
- Distinguish creator, publisher, source catalogue and licence; they are not interchangeable.
- Maintain the detailed, resource-by-resource evidence and unresolved review state in internal governance records. The public page must not expose internal workflow labels or confidential evidence, and must not describe an unverified licence as verified.
- Do not invent missing authors, credits, licence names or permission claims. A missing credit remains an internal remediation item until verified.
- A central page does not replace notices that a resource's terms require adjacent to the resource, in a download, in an offline bundle, or in another distribution channel. Place those notices where the applicable condition requires them.
- The page is a presentation/discovery surface. It records source attribution and provenance; unresolved licence/re-distribution terms are not used as an automatic resource-enablement blocker under the product policy.

Implementation is tracked in [#116 — Build a dedicated Sources & Attributions page](https://github.com/innovatebits/qiraathub-website/issues/116). Implemented 2026-12-29 (pending merge): `/about/sources-and-attributions`, gated by the parent `pageAbout` flag, renders a typed public catalogue (`apps/web/src/lib/site/attributions.ts`) grouped by resource family — Arabic text/script, all shipped translation/transliteration/tafsir editions from the data-driven catalogue plus the reader's bundled companion editions, word-by-word, metadata/artwork, per-reciter audio, and the OFL fonts (the only entries naming a licence, from their bundled notices). Linked from the footer, About credits and the Quran index; entries follow feature availability. Tests cover rendering, entries/links and absence of internal rights-review metadata, including a negative test of the leakage guard. Still outstanding before #116 closes: manual keyboard/screen-reader/RTL review, and the independent rights-evidence path in #9/#74/#94 — this page is attribution, not clearance.
