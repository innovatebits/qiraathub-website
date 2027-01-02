# Language and locale audit (#81 catalogue, #84 interface localization)

Audited 2027-01-02 against main `7ac3c30`. Ownership stays as the issues
define it: #81 owns resource identity/coverage/rights, #84 owns interface
localization, #17 owns reader selection precedence/persistence, ADR-016
keeps the dimensions independent. No translation was invented and no rights
status changed by this audit; attribution is not clearance.

## Supported matrix (shipped, not aspirational)

| Dimension          | Shipped today                                                                                                                             | Source of truth                                                  |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Interface language | English (`en`) only                                                                                                                       | `SUPPORTED_INTERFACE_LOCALES` in `apps/web/src/lib/site/i18n.ts` |
| Quran translations | 49 editions across 32 catalogue languages (Urdu 5, English 4, Albanian/Indonesian/French 3, Hindi 1, …) plus bundled Saheeh International | `packages/quran-data/src/catalogue.ts` over the library JSON     |
| Transliterations   | 4 editions (3 English, 1 Turkish) plus bundled English (tajweed)                                                                          | same catalogue, `kind: "transliteration"`                        |
| Tafsirs            | 4 editions, catalogued separately, never presented as translations                                                                        | same catalogue, `kind: "tafsir"`                                 |
| Word-by-word gloss | English, separately typed                                                                                                                 | `word-by-word-source.json`                                       |

A language in the translation catalogue does **not** mean the interface is
available in that language, and vice versa. Arabic Quran text is never
localized. Catalogue rights records are carried verbatim (`unreviewed` /
`unknown` where that is the record) and are not a runtime gate (ADR-022);
only exact editions are selectable, editions are never combined, and a
saved edition is never silently substituted (#17 resolver + drawer).

## Defect fixed in this slice

The profile "Preferred language" field was free text: any BCP 47 tag could
be saved, nothing consumed the value, and the interface stayed English —
implying support that does not exist (#84: no language advertised before
its strings and QA are complete). The i18n foundation
(`resolveInterfaceLocale`, `interfaceDirection`, message registry) also had
no consumer; the root layout hardcoded the site locale.

Now: the profile field is an **Interface language** select listing only
supported locales, with copy stating the interface is English-only today
and that Quran translation is chosen separately. A previously saved
unsupported value (e.g. `ur`) is preserved as a labelled
"not yet available" option — kept, explained, never silently replaced —
and takes effect only when that locale joins the supported list. The root
layout takes `lang`/`dir` from the i18n foundation.

## Remaining (#81 / #84, unchanged ownership)

- #81: per-edition script/convention/coverage fields beyond the current
  id/name/language/source records; candidate research matrix for the
  investigation languages; rights review/clearance itself (#9); quality
  review, correction and withdrawal workflow evidence.
- #84: extracting UI strings into the message registry, translating and
  QA-reviewing a second interface locale before advertising it, guest
  interface-locale persistence and sign-in merge (#17/#88), regional
  terminology mapping (fathah/zabar etc.), numerals/dates/pluralization
  review, manual RTL/mixed-script and screen-reader verification (#35).
- #17 remainder (independent interface/learning/transliteration
  preferences, account-partitioned snapshots, DB constraint widening)
  still owns wiring a saved interface locale into rendering once a second
  locale is actually supported.
