import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { announcement, getActiveAnnouncement } from "../../lib/site/announcement-config";
import { featureFlags } from "../../lib/features/features";
import { getLegalFacts } from "../../lib/site/legal-facts";
import { legalConfig } from "../../lib/site/legal-config";
import { siteConfig } from "../../lib/site/site-config";

export const metadata: Metadata = {
  title: "Cookies and Storage",
  description: `How ${siteConfig.name} uses cookies and browser storage.`,
};

const announcementBannerActive = featureFlags.announcementBanner && getActiveAnnouncement(announcement) !== null;

export default function CookiesPage() {
  const facts = getLegalFacts();
  const noCookiesOfOurOwn = !facts.accounts;

  return (
    <LegalPage
      intro={`This notice explains what ${siteConfig.name} stores in your browser and why. We do not use advertising cookies or cross-site tracking${facts.analytics ? ", and our analytics do not use cookies" : ", and we do not currently use analytics"}.`}
      title="Cookies and Storage Notice"
    >
      <LegalSection title="What we store">
        <ul className="list-disc space-y-1 pl-5">
          {facts.accounts ? (
            <li>
              <strong>Sign-in session (cookies, only if you sign in):</strong> keeps you signed in. Required for
              account features and removed when you sign out or clear your cookies.
            </li>
          ) : null}
          <li>
            <strong>Reader preferences (local storage):</strong> remember your layout, translation and font choices
            on your device. They are not sent to us{facts.preferenceSync ? " unless you sign in and choose to sync them" : ""}.
          </li>
          {facts.readerLocalState ? (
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
          {facts.offline ? (
            <li>
              <strong>Offline content (cache and IndexedDB):</strong> saves Quran pages you have viewed so they work
              offline.
            </li>
          ) : (
            <li>
              <strong>Offline page caching:</strong> currently off. Any cache from a previous version is cleared when
              this device next loads the updated app online; a disconnected device cannot be cleared remotely.
            </li>
          )}
          {facts.personalReading ? (
            <li>
              <strong>Personal changes (IndexedDB):</strong> when you are signed in, pending changes to your saved
              items can be queued in your browser until they sync.
            </li>
          ) : null}
          {facts.contactForm ? (
            <li>
              <strong>Cloudflare Turnstile (contact and feedback pages only):</strong> a third-party check that a
              person is submitting the form. Cloudflare may set or read its own cookies or browser storage on those
              pages for that purpose, under Cloudflare&apos;s own policies. It is not loaded anywhere else.
            </li>
          ) : null}
        </ul>
        {noCookiesOfOurOwn ? (
          <p>We do not currently set any cookies of our own, because accounts are not currently offered.</p>
        ) : null}
        {facts.audio ? (
          <p>
            When you play recitation audio, your browser fetches the files from the audio provider, which may log the
            request. See the{" "}
            <a className="underline" href="/privacy">
              Privacy Policy
            </a>
            .
          </p>
        ) : null}
      </LegalSection>

      {facts.analytics ? (
        <LegalSection title="Analytics">
          <p>
            We use Cloudflare Web Analytics to count visits and measure performance on public pages. It does not use
            cookies or other browser storage, and it is not loaded on account, sign-in or other personal pages. We do
            not load it if your browser sends a Do Not Track or Global Privacy Control signal.
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="Why there is no cookie banner">
        <p>
          Everything above is used only to provide features you ask for or to keep the service secure, so we do not set
          non-essential cookies and do not show a consent banner. If we ever add analytics cookies, advertising or
          other optional tracking, we will update this page and ask for your consent before using it.
        </p>
      </LegalSection>

      <LegalSection title="Managing storage">
        <p>
          You can clear cookies, site data and caches in your browser settings.{" "}
          {facts.accounts ? "Doing so will sign you out and remove" : "Doing so removes"} locally saved preferences
          {facts.offline ? " and any offline content" : ""} stored on this device. Because these items live only on your
          device, clearing them does not delete anything we hold about you; see the{" "}
          <a className="underline" href="/privacy">
            Privacy Policy
          </a>{" "}
          for that. Questions: {legalConfig.privacyEmail}.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
