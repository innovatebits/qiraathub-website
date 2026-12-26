/**
 * Optional site-wide announcement, driven by version-controlled data and gated by the
 * `announcementBanner` flag. It ships EMPTY (`null`): nothing is shown until a real
 * announcement is added here. Keep the message short and factual.
 */
export type Announcement = {
  /** Stable id. Changing it shows the banner again to people who dismissed an earlier one. */
  id: string;
  message: string;
  /** Optional link: an on-site path ("/changelog") or an absolute https URL. Anything else is ignored. */
  linkHref?: string;
  linkLabel?: string;
  /** Optional ISO date (YYYY-MM-DD) after which the banner is no longer shown. */
  expiresOn?: string;
};

export const announcement: Announcement | null = null;

export const DISMISSED_STORAGE_PREFIX = "qiraathub:announcement-dismissed:";

export function dismissedStorageKey(id: string): string {
  return `${DISMISSED_STORAGE_PREFIX}${id}`;
}

export function isSafeLink(href: string | undefined): href is string {
  if (!href) return false;
  if (href.startsWith("/") && !href.startsWith("//") && !href.includes("\\")) return true;
  try {
    const url = new URL(href);
    return url.protocol === "https:" && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

/**
 * Returns the announcement to show, or null if there is none, it is blank or it has expired.
 * An unsafe or incomplete link is dropped; the message itself is still shown.
 */
export function getActiveAnnouncement(value: Announcement | null = announcement, now: Date = new Date()): Announcement | null {
  if (!value || value.id.trim() === "" || value.message.trim() === "") return null;
  if (value.expiresOn) {
    const expiry = Date.parse(`${value.expiresOn}T23:59:59Z`);
    if (Number.isNaN(expiry) || now.getTime() > expiry) return null;
  }
  const linkOk = isSafeLink(value.linkHref) && Boolean(value.linkLabel?.trim());
  return {
    id: value.id,
    message: value.message,
    ...(value.expiresOn ? { expiresOn: value.expiresOn } : {}),
    ...(linkOk ? { linkHref: value.linkHref, linkLabel: value.linkLabel } : {}),
  };
}
