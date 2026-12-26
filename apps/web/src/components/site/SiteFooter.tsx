import Link from "next/link";
import { legalNav } from "../../lib/site/legal-config";
import { footerNav, primaryNav, siteConfig, visibleLinks, type NavLink } from "../../lib/site/site-config";

export function SiteFooter({
  links = visibleLinks(footerNav),
  // Reading settings is a drawer in the redesigned shell, so it is not an Explore destination.
  exploreLinks = visibleLinks(primaryNav).filter((link) => link.href !== "/settings"),
  year = new Date().getFullYear(),
}: Readonly<{
  links?: readonly NavLink[];
  /** Links for the "Explore" column. */
  exploreLinks?: readonly NavLink[];
  year?: number;
}>) {
  const legalLinks = links.filter((link) => legalNav.some((legal) => legal.href === link.href));
  const aboutLinks = links.filter((link) => !legalNav.some((legal) => legal.href === link.href));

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
