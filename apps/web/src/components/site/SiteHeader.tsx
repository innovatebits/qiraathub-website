import Link from "next/link";
import { featureFlags, hasEnabledAuthMethod } from "../../lib/features";
import { footerNav, primaryNav, siteConfig, visibleLinks, type NavLink } from "../../lib/site-config";
import { NavDrawer } from "./NavDrawer";
import { SettingsDrawer } from "./SettingsDrawer";

type SiteHeaderProps = Readonly<{
  links?: readonly NavLink[];
  /** "quran" is the redesigned compact bar (feature flag `readerV2`). */
  variant?: "default" | "quran";
}>;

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
      <span className="text-[15px] font-semibold tracking-tight">{siteConfig.name}</span>
    </Link>
  );
}

export function SiteHeader({
  links = visibleLinks(primaryNav),
  variant = featureFlags.readerV2 ? "quran" : "default",
}: SiteHeaderProps) {
  if (variant === "quran") {
    const searchLink = links.find((link) => link.href === "/search");
    const settingsLink = links.find((link) => link.href === "/settings");
    return (
      <header className="site-header site-header--quran">
        <div className="qh-bar">
          <Brand />
          <div className="qh-actions">
            {hasEnabledAuthMethod() ? (
              <Link className="qh-text-action" href="/sign-in">
                Sign in
              </Link>
            ) : null}
            {searchLink ? (
              <Link aria-label="Search" className="qh-icon-button" href={searchLink.href}>
                <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
                  <circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" />
                  <path d="m16 16 4 4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                </svg>
              </Link>
            ) : null}
            {settingsLink ? (
              <SettingsDrawer
                features={{
                  translations: featureFlags.translations,
                  transliteration: featureFlags.transliteration,
                  mushafLayout: featureFlags.mushafLayout,
                }}
              />
            ) : null}
            <NavDrawer links={links} secondaryLinks={visibleLinks(footerNav)} />
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="site-header border-b">
      <div className="site-header__inner mx-auto max-w-7xl px-5 sm:px-8">
        <Brand />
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
