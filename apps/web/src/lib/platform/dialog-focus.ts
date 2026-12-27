import type { KeyboardEvent } from "react";

/**
 * Keeps Tab inside a modal dialog.
 *
 * Chromium moves focus to the document body for one Tab press after the last control in a modal
 * dialog, before it returns to the first. That is a keyboard dead stop with no visible focus. This
 * handler wraps at both ends, so the order is a closed loop.
 */
export function wrapDialogFocus(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const dialog = event.currentTarget;
  const items = Array.from(
    dialog.querySelectorAll<HTMLElement>(
      'a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (item) =>
      item.tabIndex >= 0 &&
      !item.hasAttribute("disabled") &&
      item.getClientRects().length > 0,
  );

  const first = items[0];
  const last = items[items.length - 1];
  if (!first || !last) return;

  const active = document.activeElement;
  const inside = active instanceof HTMLElement && dialog.contains(active);

  if (event.shiftKey && (!inside || active === first)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (!inside || active === last)) {
    event.preventDefault();
    first.focus();
  }
}
