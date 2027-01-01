/** Shared by the legacy in-bundle search (reader.ts) and the shard-backed store (store.ts), so both rank identically. */
export function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/\p{M}/gu, "")
    .replace(/\u0640/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ؤ/gu, "و")
    .replace(/ئ/gu, "ي")
    .replace(/ء/gu, "")
    .replace(/ى/gu, "ي")
    .replace(/ة/gu, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

/**
 * Matching-only variants of a field. The shipped Uthmani text writes some long a sounds
 * without a full alef (dagger alef in print, absent in this corpus), so a reader typing the
 * standard full-alef spelling of the last word of 1:2 found nothing (#14 known gap).
 * Indexing an alef-stripped variant alongside the exact form lets either spelling match.
 * Alef-stripped matches are capped below exact phrase matches in scoreSearchVariants, so a
 * query that differs only by an alef (for example a verb form with and without it) still
 * ranks exact matches first. Canonical/displayed text is never changed; these strings exist
 * only in the search index.
 */
export function normalizeSearchVariants(value: string): string[] {
  const base = normalizeSearch(value);
  const alefStripped = base.replace(/\u0627/gu, "");
  return alefStripped === base ? [base] : [base, alefStripped];
}

export function scoreSearchVariants(
  normalizedValues: string[],
  normalizedQuery: string,
  queryTokens: string[],
) {
  const exact = scoreSearchField(normalizedValues[0] ?? "", normalizedQuery, queryTokens);
  const strippedField = normalizedValues[1];
  if (!strippedField) return exact;
  const strippedQuery = normalizedQuery
    .replace(/\u0627/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  if (!strippedQuery) return exact;
  const strippedTokens = strippedQuery.split(" ");
  return Math.max(
    exact,
    Math.min(2, scoreSearchField(strippedField, strippedQuery, strippedTokens)),
  );
}

export function scoreSearchField(
  normalizedValue: string,
  normalizedQuery: string,
  queryTokens: string[],
) {
  if (!normalizedValue) return 0;
  if (normalizedValue === normalizedQuery) return 4;
  const paddedValue = ` ${normalizedValue} `;
  if (paddedValue.includes(` ${normalizedQuery} `)) return 3;
  if (normalizedValue.includes(normalizedQuery)) return 2;
  if (queryTokens.length === 1) return 0;

  return queryTokens.every((token) => paddedValue.includes(` ${token} `)) ? 1 : 0;
}
