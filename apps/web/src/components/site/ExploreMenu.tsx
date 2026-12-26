"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { NavLink } from "../../lib/site/site-config";

export function ExploreMenu({ links }: Readonly<{ links: readonly NavLink[] }>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      // Escape from inside the panel would otherwise drop focus to the page.
      triggerRef.current?.focus();
    }
    function onPointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  if (links.length === 0) return null;

  return (
    <div
      className="qh-explore"
      onBlur={(event) => {
        // Tabbing out of the disclosure closes it; focus moving inside keeps it open.
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      ref={containerRef}
    >
      <button
        aria-controls={open ? panelId : undefined}
        aria-expanded={open}
        className="qh-explore__trigger"
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        type="button"
      >
        Explore
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path
            d="m6 9 6 6 6-6"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
      </button>
      {open ? (
        <div className="qh-explore__panel" id={panelId}>
          {links.map((link) => (
            <Link
              className="qh-explore__link"
              href={link.href}
              key={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}