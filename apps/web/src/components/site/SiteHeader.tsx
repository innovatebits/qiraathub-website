import Link from "next/link";
import { featureFlags, hasEnabledAuthMethod } from "../../lib/features";
import { getFeatureAvailability } from "../../lib/feature-availability";
import { AccountMenu } from "./AccountMenu";
import { accountNav, footerNav, primaryNav, siteConfig, visibleLinks, type NavLink } from "../../lib/site-config";
import { getHeaderData } from "@qiraathub/quran-data/header-data";
import { ExploreMenu } from "./ExploreMenu";
import { NavDrawer } from "./NavDrawer";
import { SearchDialog } from "./SearchDialog";
import { getTransliterationLibrary, getTranslationLibrary } from "@qiraathub/quran-data/translation-library";
import { getAyahGlyphs } from "@/lib/glyph-data";
import { SettingsDrawer, type DrawerPreview } from "./SettingsDrawer";

type SiteHeaderProps = Readonly<{
  links?: readonly NavLink[];
  /** "quran" is the redesigned compact bar (feature flag `readerV2`). */
  variant?: "default" | "quran";
}>;

/** The first verses of Al-Fatihah, for the settings Preview box. */
function getSettingsPreview(): DrawerPreview | undefined {
  // Precomputed (see header-data.ts): the header renders on every page, so it must not load the full corpus.
  const { previewAyahs, firstAyahGlosses } = getHeaderData();
  const ayahs = previewAyahs.map((ayah) => ({
    number: ayah.number,
    arabic: ayah.textUthmani,
    translation: featureFlags.translations ? ayah.translation : null,
    glyphWords: getAyahGlyphs(1, ayah.number),
  }));
  const first = ayahs[0];
  if (!first) return undefined;
  const glosses = featureFlags.wordByWord ? firstAyahGlosses : undefined;
  const firstGlyphs = first.glyphWords;
  const arabicWords = first.arabic.split(/\s+/u).filter(Boolean);
  // Words are only paired with glosses when the two lists line up.
  const words =
    glosses && glosses.length === arabicWords.length
      ? arabicWords.map((arabic, index) => ({ arabic, gloss: glosses[index] ?? null, glyph: firstGlyphs?.[index] ?? null }))
      : arabicWords.map((arabic) => ({ arabic, gloss: null, glyph: null }));
  return { ayahs, words };
}

function Brand() {
  return (
    <Link aria-label={`${siteConfig.name} home`} className="site-brand flex items-center gap-3" href="/">
      <span className="site-brand__mark grid size-9 place-items-center rounded-xl">
        <svg aria-hidden="true" className="size-5" fill="none" viewBox="0 0 24 24">
          <path d="M4 6.5c2.8-.9 5.5-.5 8 1.1v11c-2.5-1.6-5.2-2-8-1.1v-11Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M20 6.5c-2.8-.9-5.5-.5-8 1.1v11c2.5-1.6 5.2-2 8-1.1v-11Z" stroke="currentColor" strokeWidth="1.5" />
          <path d="M12 7.6v11" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </span>
      <span className="site-brand__name text-[15px] font-semibold tracking-tight">{siteConfig.name}</span>
    </Link>
  );
}

export function SiteHeader({
  links = visibleLinks(primaryNav),
  variant = featureFlags.readerV2 ? "quran" : "default",
}: SiteHeaderProps) {
  const accountLinks = visibleLinks(accountNav, getFeatureAvailability());
  if (variant === "quran") {
    const searchLink = links.find((link) => link.href === "/search");
    const settingsLink = links.find((link) => link.href === "/settings");
    const exploreLinks: NavLink[] = links.filter((link) => ["/quran", "/juz"].includes(link.href));
    if (exploreLinks.some((link) => link.href === "/quran")) {
      exploreLinks.push({ label: "Revelation Order", href: "/quran?view=revelation" });
    }
    return (
      <header className="site-header site-header--quran">
        <div className="qh-bar">
          <Brand />
          <nav aria-label="Primary navigation" className="qh-nav">
            <ExploreMenu links={exploreLinks} />
          </nav>
          <div className="qh-actions">
            {searchLink ? (
              <SearchDialog
                href={searchLink.href}
                surahs={getHeaderData().surahs.map((surah) => ({
                  number: surah.number,
                  name: surah.nameTransliteration,
                  arabic: surah.nameArabic,
                }))}
                voice={featureFlags.searchVoice}
              />
            ) : null}
            {settingsLink ? (
              <SettingsDrawer
                features={{
                  translations: featureFlags.translations,
                  transliteration: featureFlags.transliteration,
                  mushafLayout: featureFlags.mushafLayout,
                  wordByWord: featureFlags.wordByWord,
                }}
                preview={getSettingsPreview()}
                transliterations={
                  featureFlags.transliteration
                    ? getTransliterationLibrary().map(({ id, name, language }) => ({ id, name, language }))
                    : undefined
                }
                translations={
                  featureFlags.translations
                    ? getTranslationLibrary().map(({ id, name, language }) => ({ id, name, language }))
                    : undefined
                }
              />
            ) : null}
            <AccountMenu links={accountLinks} signInAvailable={hasEnabledAuthMethod()} />
            {hasEnabledAuthMethod() ? (
              <noscript>
                <Link className="qh-text-action" href="/sign-in">
                  Sign in
                </Link>
              </noscript>
            ) : null}
            <NavDrawer accountLinks={accountLinks} links={links} secondaryLinks={visibleLinks(footerNav)} />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="site-header border-b">
      <div className="site-header__inner mx-auto max-w-7xl px-5 sm:px-8">
        <Brand />
        <span className="site-header__account">
          <AccountMenu links={accountLinks} signInAvailable={hasEnabledAuthMethod()} />
        </span>
        <nav aria-label="Main navigation" className="site-nav text-sm">
          {links.map((link) => (
            <Link className="site-nav__link" href={link.href} key={link.href}>
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
