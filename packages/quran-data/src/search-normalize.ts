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
