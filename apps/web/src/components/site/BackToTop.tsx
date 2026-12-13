"use client";

import { useEffect, useState } from "react";

/** The page must be scrolled past this many pixels before the control appears. */
export const BACK_TO_TOP_THRESHOLD = 400;

/** True when the page has scrolled far enough to show the control. */
export function shouldShowBackToTop(scrollY: number): boolean {
  return scrollY > BACK_TO_TOP_THRESHOLD;
}

/**
 * Floating "Top" link for long pages. The `#top` fragment scrolls to the top of the
 * document on its own, so the control works without JavaScript. A click also moves
 * focus to the main content, so keyboard and screen reader users continue from there.
 */
export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setVisible(shouldShowBackToTop(window.scrollY));
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <a
      aria-label="Back to top"
      className="back-to-top"
      href="#top"
      onClick={(event) => {
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        // Replace the URL instead of adding a fragment entry to the history.
        window.history.replaceState(null, "", window.location.pathname + window.location.search);
        const main = document.getElementById("main-content");
        if (main) {
          // <main> is not focusable by default; make it a programmatic focus target.
          if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
          main.focus({ preventScroll: true });
        }
      }}
    >
      <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
        <path
          d="M12 19V6m0 0-6 6m6-6 6 6"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="1.8"
        />
      </svg>
      <span className="back-to-top__label">Top</span>
    </a>
  );
}
