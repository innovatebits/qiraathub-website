"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { versePath } from "@/lib/reader/verse-nav";

/**
 * "More" menu for a verse row: open the verse's own page, or copy its link. Closes on Escape, on an
 * outside click and after an item is chosen; focus returns to the button after Escape.
 */
export function VerseMoreMenu({
  ayahNumber,
  onCopyLink,
  surahNumber,
}: Readonly<{ ayahNumber: number; onCopyLink: (path: string) => void; surahNumber: number }>) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const path = versePath({ surah: surahNumber, ayah: ayahNumber });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="qr-more" ref={rootRef}>
      <button
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`More actions for ayah ${ayahNumber}`}
        className="qr-icon-button"
        onClick={() => setOpen((value) => !value)}
        ref={buttonRef}
        type="button"
      >
        <svg aria-hidden="true" className="qr-icon" fill="currentColor" viewBox="0 0 24 24">
          <circle cx="5" cy="12" r="1.8" />
          <circle cx="12" cy="12" r="1.8" />
          <circle cx="19" cy="12" r="1.8" />
        </svg>
      </button>
      {open ? (
        <div className="qr-more__menu" id={menuId} role="menu">
          <Link className="qr-more__item" href={path} onClick={() => setOpen(false)} role="menuitem">
            Open verse page
          </Link>
          <button
            className="qr-more__item"
            onClick={() => {
              onCopyLink(path);
              setOpen(false);
            }}
            role="menuitem"
            type="button"
          >
            Copy link
          </button>
        </div>
      ) : null}
    </div>
  );
}
