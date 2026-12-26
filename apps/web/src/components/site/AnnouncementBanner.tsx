"use client";

import Link from "next/link";
import { useCallback, useSyncExternalStore } from "react";
import { dismissedStorageKey, getActiveAnnouncement, type Announcement } from "../../lib/site/announcement-config";

const DISMISS_EVENT = "qiraathub:announcement-dismissed";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(DISMISS_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DISMISS_EVENT, onChange);
  };
}

function readDismissed(id: string): boolean {
  try {
    return window.localStorage.getItem(dismissedStorageKey(id)) === "1";
  } catch {
    // Storage may be blocked; show the banner for this visit.
    return false;
  }
}

/**
 * Site-wide announcement. Dismissal is stored in this browser's local storage only and never sent anywhere.
 * The server snapshot is "hidden", so the server and first client render match and nothing flashes.
 */
export function AnnouncementBanner({ announcement }: Readonly<{ announcement: Announcement }>) {
  const visible = useSyncExternalStore(
    subscribe,
    // Re-check expiry in the browser so a long-lived page does not keep showing an expired announcement.
    () => getActiveAnnouncement(announcement) !== null && !readDismissed(announcement.id),
    () => false,
  );

  const dismiss = useCallback(() => {
    try {
      window.localStorage.setItem(dismissedStorageKey(announcement.id), "1");
    } catch {
      // Ignore: the banner is still hidden for this visit via the event below.
    }
    window.dispatchEvent(new Event(DISMISS_EVENT));
  }, [announcement.id]);

  if (!visible) return null;

  return (
    <section
      aria-label="Announcement"
      className="border-b border-[var(--line)] bg-[var(--green)] px-5 py-2.5 text-sm text-white sm:px-8"
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <p>
          {announcement.message}
          {announcement.linkHref && announcement.linkLabel ? (
            <>
              {" "}
              {announcement.linkHref.startsWith("/") ? (
                <Link className="font-medium underline underline-offset-2" href={announcement.linkHref}>
                  {announcement.linkLabel}
                </Link>
              ) : (
                <a className="font-medium underline underline-offset-2" href={announcement.linkHref} rel="noreferrer noopener" target="_blank">
                  {announcement.linkLabel}
                </a>
              )}
            </>
          ) : null}
        </p>
        <button
          aria-label="Dismiss announcement"
          className="shrink-0 rounded-full px-3 py-1 text-white/90 hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          onClick={dismiss}
          type="button"
        >
          Dismiss
        </button>
      </div>
    </section>
  );
}
