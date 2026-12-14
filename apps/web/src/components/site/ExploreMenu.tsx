"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { NavLink } from "../../lib/site-config";

export function ExploreMenu({ links }: Readonly<{ links: readonly NavLink[] }>) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onPointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  if (links.length === 0) return null;

  return (
    <div className="qh-explore" ref={containerRef}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        className="qh-explore__trigger"
        onClick={() => setOpen((value) => !value)}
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
        <div className="qh-explore__panel" role="menu">
          {links.map((link) => (
            <Link
              className="qh-explore__link"
              href={link.href}
              key={link.href}
              onClick={() => setOpen(false)}
              role="menuitem"
            >
              {link.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}