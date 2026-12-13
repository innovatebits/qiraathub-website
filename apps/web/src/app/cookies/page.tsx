import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { announcement, getActiveAnnouncement } from "../../lib/announcement-config";
import { analyticsEnabled } from "../../lib/analytics-env";
import { featureFlags } from "../../lib/features";
import { getFeatureAvailability } from "../../lib/feature-availability";
import { siteConfig } from "../../lib/site-config";

export const metadata: Metadata = {
  title: "Cookies and Storage",
  description: `How ${siteConfig.name} uses cookies and browser storage.`,
};

const announcementBannerActive = featureFlags.announcementBanner && getActiveAnnouncement(announcement) !== null;

export default function CookiesPage() {
  const features = getFeatureAvailability();
  return (
    <LegalPage
      intro={`This notice explains what ${siteConfig.name} stores in your browser. ${analyticsEnabled ? "We do not use advertising cookies, and our analytics do not use cookies." : "We do not currently use advertising or analytics cookies."}`}
      title="Cookies and Storage Notice"
    >
      <LegalSection title="What we store">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Sign-in session (cookies, only if you sign in):</strong> keeps you signed in. Required for
            account features.
          </li>
          <li>
            <strong>Reader preferences (local storage):</strong> remembers layout, translation and font choices on your device.
          </li>
          {features.readerV2 ? (
            <li>
              <strong>Theme, last reading position and daily goal (local storage):</strong> remember your light or
              dark choice, where you stopped reading, and an optional daily ayah goal with its streak. They are saved
              on your device only and are never sent to us.
            </li>
          ) : null}
          {announcementBannerActive ? (
            <li>
              <strong>Announcement dismissal (local storage):</strong> if you close the announcement banner, that
              choice is saved on your device only, so the same announcement is not shown again.
            </li>
          ) : null}
          {features.offline ? (
          <li>
            <strong>Offline content (cache and IndexedDB):</strong> saves Quran pages you have viewed so they work
            offline.
          </li>
          ) : (
            <li>
              <strong>Offline page caching:</strong> currently disabled. Any cache from a previous version is
              cleared when this device next loads the updated app online; a disconnected device cannot be cleared
              remotely.
            </li>
          )}
          {features.bookmarks || features.notes || features.readingProgress ? (
          <li>
            <strong>Personal changes (IndexedDB):</strong> if you use personal reading features, pending changes can
            be queued in your browser until they sync.
          </li>
          ) : null}
        </ul>
      </LegalSection>

      {analyticsEnabled ? (
        <LegalSection title="Analytics">
          <p>
            We use Cloudflare Web Analytics to count visits and measure performance on public pages. It does not use
            cookies or other browser storage, and it is not loaded on account, sign-in or other personal pages. We do
            not load it if your browser sends a Do Not Track or Global Privacy Control signal.
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="Why there is no consent banner">
        <p>
          The items above are used only to provide features you request{analyticsEnabled ? ", and our analytics are cookieless" : ""}. We do not set
          advertising cookies{analyticsEnabled ? "" : " or analytics cookies"}. If we add any, we will update this page and request consent
          where required. [Whether a banner is legally required depends on your audience&apos;s location and needs
          legal review.]
        </p>
      </LegalSection>

      <LegalSection title="Managing storage">
        <p>
          You can clear cookies, site data and caches in your browser settings. Doing so will sign you out and remove
          locally saved preferences and any offline content stored on this device.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
