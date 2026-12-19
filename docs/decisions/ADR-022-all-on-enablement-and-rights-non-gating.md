# ADR-022: All-on enablement policy; rights recorded, credited, not a runtime gate

- **Status:** Accepted
- **Decision date:** 2026-12-19 (formalizes the owner decision first applied 2026-12-14)
- **Decision owner:** QiraatHub product owner
- **Related:** #9, #74, #93, #94, #111, #112; ADR-005, ADR-010, ADR-014, ADR-017, ADR-018

## Context

`featureConfig` in `apps/web/src/lib/features.ts` holds 43 optional
capability flags. Since 2026-12-14, 40 are `true`; only social
OAuth (`authGoogle`, `authMicrosoft`, `authFacebook`) is `false`.
The surrounding documents disagreed with the code and with each
other: README, `docs/architecture.md` and the ADR index claimed
optional capabilities default off and that rights-uncleared content
stays unavailable, while `docs/feature-flags.md` and the content
rights register recorded the all-on owner decision and a
non-gating rights policy. No optional capability is **Ready for
release** under the FEATURE_READINESS lifecycle, and most content
resources have unknown/unreviewed rights status. Phase 0 (truth
and gates) required one recorded policy that code and docs both
tell the truth about. The owner chose to formalize all-on rather
than reverse to default-off with runtime rights enforcement.

## Decision

1. **All optional capabilities are enabled in code** (`true` in
   `featureConfig`), except social OAuth, which stays off until
   separately approved and its Supabase provider/redirect
   configuration is complete (ADR-014).
2. **Enabled is not Ready.** Enablement is an owner decision, not
   a readiness verdict. The FEATURE_READINESS lifecycle still
   records evidence honestly: capabilities remain "Implemented,
   not verified" until their evidence passes, and no capability
   may be claimed Ready for release or Released without that
   evidence.
3. **Content rights are recorded and credited, not a runtime
   gate.** Unknown/unreviewed rights status stays honestly
   recorded in the content rights register and source metadata;
   source/provider credit is given where resources are presented
   (ADR-018); no clearance, licence or permission is claimed that
   the evidence does not support. Availability comes from the
   flags and their documented availability checks (provider
   configuration, data presence, tokens), not from rights status.
   No runtime rights enforcement is added.
4. **ADR-017's boundary is preserved.** Owner acceptance of the
   audited MVP sources is not legal clearance, and this ADR does
   not extend that acceptance to resources ADR-017 excluded
   (audio, fonts, icons, CDN assets) or to resources added since
   (additional translation/tafsir/transliteration editions, glyph
   fonts, verse resources, surah descriptions). Their rights
   status remains whatever the register records — currently
   mostly unknown — and the register must be extended to cover
   them under #9.
5. **Release gates remain.** Rights review (#9), production
   readiness/go-live (#74), MVP scope and exit criteria (#93) and
   feature readiness (#94) still govern go-live claims, milestone
   inclusion and any statement that the product is release-ready.
   All-on in code does not discharge them.
6. **Flag flips are recorded in the same commit.** Any future
   change to a `featureConfig` value must update the readiness
   record (`docs/FEATURE_READINESS.md`) and the flag inventory
   (`docs/feature-flags.md`) in the same commit. A snapshot test
   (`apps/web/src/lib/feature-config-snapshot.test.ts`) pins the
   flag values and protected capabilities so a flip cannot land
   unnoticed.
7. **New capabilities** are added with a flag, a readiness record
   and an inventory row in the same change; whether a new flag
   starts on or off is an explicit owner decision recorded there,
   not a silent default.
8. Protected capabilities (guest Quran reader, Arabic text,
   surah/juz navigation, legal pages) remain unflagged and always
   available (ADR-001). Flags remain availability controls, not
   authorization; Supabase RLS and server-side checks are
   unchanged.

## Relationship to earlier ADRs

- **ADR-010 (Accepted)** is amended in part: its points 2, 5 and
  9 (only Ready/Released may be enabled; incomplete features
  default off; rights as a hard enablement gate) no longer
  describe enablement policy. Its lifecycle, evidence, milestone
  and release-record machinery remains in force and is how
  readiness continues to be tracked.
- **ADR-005 (Proposed)** keeps its status. Its build-time,
  code-level flag mechanism is the implemented pattern; its
  default-off expectation for new capabilities is superseded by
  point 7 above. Its implementation observation is updated to
  describe all-on; formal acceptance/review of ADR-005 is still
  outstanding.
- **ADR-017 (Accepted)** is unchanged and its
  acceptance-≠-clearance boundary is explicitly preserved
  (point 4).
- **ADR-018 (Accepted)** is consistent with this decision: credit
  without internal-status labels, no false clearance claims. Its
  premise that unresolved rights are not an automatic
  enablement blocker is now the recorded policy rather than an
  implication.
- **ADR-014 (Accepted)** is unchanged: email/password, email OTP
  and magic link are the account-enabled launch methods; social
  OAuth requires separate approval.

## Alternatives considered

- **Reverse to default-off with runtime rights enforcement:**
  flip the 40 enabled flags to `false`, add a rights dimension to
  `getFeatureAvailability`, and withdraw or gate the bulk content
  shipped under `apps/web/public/` (which flags alone cannot
  withdraw). This would have affirmed ADR-005/010 as written.
  Rejected by the owner: the product is intentionally available
  with credit while rights review continues, and the honest
  record — not unavailability — is the safeguard.
- **Leave the middle state** (all-on in code, default-off in
  docs): rejected. It misleads contributors, reviewers and any
  future release record, and was the Phase 0 finding.

## Consequences and safeguards

- Docs, flag comments and the readiness record are reconciled to
  this policy in the same change; remaining known inconsistencies
  outside that set (capability matrix, MVP scope dispositions)
  are tracked under #111.
- Because flags are build-time code values, disabling a
  capability still requires a reviewed change and redeploy;
  there is no runtime kill switch (ADR-005 consequence stands).
- Bulk content under `apps/web/public/` is directly downloadable
  regardless of flags; that is now a stated property of the
  system, not an oversight, and the rights register follow-up
  under #9 must cover those editions.
- If a rights holder objects or a review concludes a resource
  must not be distributed, the response is to disable the
  capability and remove the content in a corrective change, and
  record it — this ADR does not pre-authorize continued use
  against a known prohibition.
- Provider configuration (Supabase auth/SMTP, Turnstile,
  analytics token, audio CDN terms) is not proven by flags being
  on; go-live evidence under #74 must verify it separately.
