# Child safeguarding, learner privacy and age-appropriate requirements

**Issue:** [#77](https://github.com/innovatebits/qiraathub-website/issues/77) · **Release gate:** G5 in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) (#74) · **Related:** #58 (volunteers), #61/#82/#85 (lessons), #88 (data lifecycle), #91 (reports), #106/#107 (analytics, ads), #108 (browser permissions)  
**Written against `main`:** 2026-12-13

> **Status: draft requirements for owner, legal and educator review. This is not legal advice and approves nothing.** No legal review, safeguarding review or educator review has taken place, and none is claimed. The product collects no age data and has no child-facing feature; nothing here authorises either. Requirement wording is a proposal until qualified reviewers confirm it.

## 1. What the product does today (evidence from `main`)

| Question                                                                             | Finding                                                                                                                                                                                                      | Evidence                                                                                    |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Is there any age, date of birth, school, guardian, phone, address or location field? | **No.** Account tables hold language, reader preferences, bookmarks, notes, reading progress                                                                                                                 | `supabase/migrations/`; guarded by `apps/web/src/lib/governance/child-safeguarding.test.ts` |
| Does an account require age screening or guardian consent?                           | **No.** Anyone with an email address can register when an auth method is enabled; email auth flags are enabled in code (ADR-022); social OAuth is off                                                        | `actions/auth.ts`, feature flags                                                            |
| Is any child-facing or lesson feature implemented?                                   | **No** learning routes exist (#85 is not started)                                                                                                                                                            | `apps/web/src/app`                                                                          |
| Messaging, public profiles, feeds, public progress?                                  | **None** exist                                                                                                                                                                                               | route inventory in [CAPABILITY_MATRIX.md](CAPABILITY_MATRIX.md)                             |
| Camera, microphone or geolocation use?                                               | **None** in source; the Permissions-Policy header denies camera, microphone, geolocation, payment and USB                                                                                                    | `lib/platform/security-headers.ts`                                                          |
| Streaks, badges, leaderboards or similar pressure mechanics?                         | **None found** by source search                                                                                                                                                                              | `apps/web/src`                                                                              |
| Analytics or advertising?                                                            | Cloudflare Web Analytics is cookieless, flag-enabled but loads only with a valid public token, and not loaded on account or sign-in pages; no ads                                                            | `analytics-env.ts`, privacy page                                                            |
| Contact route                                                                        | A public form: category, optional location, message, optional reply email; no age or identity field                                                                                                          | `actions/contact.ts`, `contact_reports`                                                     |
| Privacy-page wording on children                                                     | The Children section says the service is for a general audience and that personal data is not knowingly collected from children "without appropriate consent", with a bracketed placeholder for legal review | `apps/web/src/app/privacy/page.tsx`                                                         |

**Mismatch for legal review.** The privacy page implies a consent mechanism for children. None exists: there is no age question, no guardian flow and no way to tell a child's account from an adult's. Either the wording or the product must change, which is a decision for the owner and counsel. I have not edited the legal text.

## 2. Proposed requirements

IDs are stable so tests, issues and reviews can cite them.

### Audience and data minimisation

- **R-01** Adult, age-neutral learning is the default. Do not assume every beginner is a child.
- **R-02** Do not collect date of birth, exact age, school, address, location, photo, voice recording or guardian details unless a documented need and qualified legal review establish necessity.
- **R-03** Quran reading and the approved guest learning slice need no account. Do not add child accounts or guardian flows before their legal and operational requirements are reviewed.
- **R-04** Prefer guest and local-only state where justified. Local storage alone does not establish compliance or shared-device safety.
- **R-05** Do not use learner data for advertising, profiling, behavioural targeting, public ranking or unrelated analytics.
- **R-06** Do not infer age from behaviour or country.

### Communication and community

- **R-07** No messaging, public profiles, public learner-generated content, social feeds or public learner progress in the initial scope.
- **R-08** No unmoderated child-to-adult communication. The contact form remains one-way and must not invite a child's personal details.
- **R-09** No camera, microphone, geolocation or notification permission request without an explicit user action, a purpose explanation, a fallback and approval under #108.

### UX and content

- **R-10** No manipulative streaks, shame, urgency, social comparison or reward pressure; no dark patterns.
- **R-11** Make adult or child presentation an explicit choice only where genuinely required.
- **R-12** Keyboard, screen-reader, zoom and reflow, contrast, reduced-motion, RTL and audio-alternative requirements apply to every learning screen (#35).
- **R-13** Instructional Arabic and Quran content needs educator approval (#61, #82) and provenance and rights review (#9, #76). No religious rulings, recitation-correctness claims, proficiency scores or AI grading claims.
- **R-14** Review status must not be worded as scholarly endorsement.

### Reports, volunteers and operations

- **R-15** A safety, abuse, harmful-content and privacy-request route is defined with #91, with restricted access and retention set only after review. Safeguarding reports must not land in an ordinary support inbox without access controls.
- **R-16** Volunteer and reviewer access to anything involving minors follows #58 vetting and least privilege. No unsupervised contact with minors.
- **R-17** Incident escalation is defined, with a named decision authority (role).

### Privacy controls

- **R-18** A personal-data inventory (section 3) is approved before any child-facing flow is enabled.
- **R-19** Retention, deletion, export and processor terms are defined and approved; account deletion and export (#88) must cover any new data.
- **R-20** Shared-device behaviour is defined: sign-out clears this device's personal data when nothing is pending (#154); account switching must not leak.
- **R-21** Every optional child-facing feature (none exists today) sits behind its own flag, default off, until all approvals pass the #94 gate. This is a proposed requirement for future child-facing features; it does not change ADR-022 enablement of current capabilities. Guest reading and adult learning stay available with those flags off.

## 3. Personal-data inventory (current system)

Retention, legal basis and processor terms are **not defined**; those columns are for the owner and counsel.

| Data                                                            | Purpose                 | Collected where                                 | Stored in                                  | Processor                                            | Deletion and export                                                                | Retention                                       |
| --------------------------------------------------------------- | ----------------------- | ----------------------------------------------- | ------------------------------------------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------- |
| Email address, password hash                                    | Sign-in                 | Auth forms (email methods enabled, ADR-022)     | Supabase `auth`                            | Supabase; email delivery provider if selected (#102) | In-app deletion and export                                                         | Not defined                                     |
| Preferred language, reader preferences                          | Personalisation         | Settings, profile                               | `profiles`                                 | Supabase                                             | Export and deletion cover it                                                       | Not defined                                     |
| Bookmarks, notes, reading progress                              | Personal study          | Reader                                          | Supabase tables and the device's IndexedDB | Supabase                                             | Export and deletion cover it; device data cleared on sign-out when nothing pending | Not defined                                     |
| Contact message, optional reply email, hashed client identifier | Support and corrections | Contact form                                    | `contact_reports`                          | Supabase; Cloudflare Turnstile verifies the request  | **No user-facing deletion route**                                                  | Not defined (owner and privacy approval needed) |
| Visit counts                                                    | Measurement             | Cloudflare Web Analytics (flag on, token-gated) | Cloudflare                                 | Cloudflare                                           | Not applicable (cookieless)                                                        | Provider-defined                                |

## 4. Gates before any child-facing flow

All must be recorded with evidence; none is done.

1. Qualified legal review of the obligations in the target jurisdictions, and of the privacy notice.
2. Audience and age-band assumptions documented with reviewer evidence.
3. Approved data inventory, purpose limitation, retention, deletion and processor map (R-18, R-19).
4. Educator and safeguarding review of content and UX (R-10 to R-14).
5. Approved reporting and escalation route and access controls (R-15, R-17).
6. Volunteer safeguarding requirements agreed with #58 (R-16).
7. Privacy, access-control, account-switch, deletion and accessibility tests passing.
8. Release evidence recorded under #74 and #94.

## 5. Decisions needed

1. **Owner and counsel:** fix the privacy page's Children wording or add the consent mechanism it implies (section 1). **Decided by the owner in chat, 2026-12-13; not yet reflected in the issue or ADR text.** The owner chose to reword the page to match the product (no age screening, general audience); counsel must still confirm the wording, and the page is not yet changed.
2. **Owner:** are accounts for children in scope at all, or is the first release adult and guest only? (R-03 proposes the latter.) **Decided by the owner in chat, 2026-12-13; not yet reflected in the issue or ADR text.** The first release is adult and guest only; no child accounts or guardian flows.
3. **Counsel:** which jurisdictions apply and what they require before collecting any data from minors.
4. **Owner and privacy review:** retention for `contact_reports`, and whether a user-facing deletion route is required.
5. **Educators and safeguarding reviewer:** intended age bands, if any, and review criteria. None are assumed here.
6. **Owner:** the report route and who may read safeguarding reports (#91).
