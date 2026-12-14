import Link from "next/link";
import { legalNav } from "../../lib/legal-config";
import { footerNav, primaryNav, siteConfig, visibleLinks, type NavLink } from "../../lib/site-config";

export function SiteFooter({
  links = visibleLinks(footerNav),
  // Reading settings is a drawer in the redesigned shell, so it is not an Explore destination.
  exploreLinks = visibleLinks(primaryNav).filter((link) => link.href !== "/settings"),
  year = new Date().getFullYear(),
  variant = "default",
}: Readonly<{
  links?: readonly NavLink[];
  /** Links for the "Explore" column of the "quran" variant. */
  exploreLinks?: readonly NavLink[];
  year?: number;
  /** "quran" is the redesigned footer (feature flag `readerV2`). */
  variant?: "default" | "quran";
}>) {
  const legalLinks = links.filter((link) => legalNav.some((legal) => legal.href === link.href));
  const aboutLinks = links.filter((link) => !legalNav.some((legal) => legal.href === link.href));

  if (variant === "quran") {
    return (
      <footer className="site-footer site-footer--quran">
        <div className="qf-inner">
          <div className="qf-about">
            <p className="qf-brand">{siteConfig.name}</p>
            <p className="qf-tagline">Built with care. Rooted in reliable sources.</p>
          </div>
          {exploreLinks.length > 0 || aboutLinks.length > 0 ? (
            <nav aria-label="Footer" className="qf-columns">
              {exploreLinks.length > 0 ? (
                <div aria-labelledby="qf-explore" className="qf-column" role="group">
                  <h2 id="qf-explore">Explore</h2>
                  <ul>
                    {exploreLinks.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href}>{link.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {aboutLinks.length > 0 ? (
                <div aria-labelledby="qf-about" className="qf-column" role="group">
                  <h2 id="qf-about">About</h2>
                  <ul>
                    {aboutLinks.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href}>{link.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {legalLinks.length > 0 ? (
                <div aria-labelledby="qf-legal" className="qf-column" role="group">
                  <h2 id="qf-legal">Legal</h2>
                  <ul>
                    {legalLinks.map((link) => (
                      <li key={link.href}>
                        <Link href={link.href}>{link.label}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </nav>
          ) : null}
        </div>
        <p className="qf-copyright">
          © {year} {siteConfig.name}
        </p>
      </footer>
    );
  }

  return (
    <footer className="site-footer mt-8 border-t text-xs">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 sm:px-8 md:flex-row md:items-center md:justify-between">
        <p>
          © {year} {siteConfig.name} · Built with care. Rooted in reliable sources.
        </p>
        {links.length > 0 ? (
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link className="hover:text-[var(--green)] hover:underline" href={link.href}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
    </footer>
  );
}
