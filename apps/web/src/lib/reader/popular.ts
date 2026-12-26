/** Frequently opened surahs and verses, as plain links (no tracking, no personalization). */
export type PopularLink = Readonly<{ label: string; surah: number; ayah?: number }>;

export const POPULAR_LINKS: readonly PopularLink[] = [
  { label: "Ayatul Kursi", surah: 2, ayah: 255 },
  { label: "Yaseen", surah: 36 },
  { label: "Al-Mulk", surah: 67 },
  { label: "Ar-Rahman", surah: 55 },
  { label: "Al-Waqi'ah", surah: 56 },
  { label: "Al-Kahf", surah: 18 },
  { label: "Al-Muzzammil", surah: 73 },
];

export function popularHref(link: PopularLink): string {
  return `/surah/${link.surah}${link.ayah ? `#ayah-${link.ayah}` : ""}`;
}
