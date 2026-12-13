"use client";

import Link from "next/link";
import { useRef } from "react";
import type { NavLink } from "../../lib/site-config";

/**
 * Right-hand navigation drawer. Uses a native modal <dialog>, which provides focus trapping,
 * Escape to close and an inert background without extra code.
 */
export function NavDrawer({ links, secondaryLinks = [] }: Readonly<{ links: readonly NavLink[]; secondaryLinks?: readonly NavLink[] }>) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  function close() {
    dialogRef.current?.close();
  }

  return (
    <>
      <button
        aria-controls="nav-drawer"
        aria-haspopup="dialog"
        aria-label="Open navigation menu"
        className="qh-icon-button"
        onClick={() => dialogRef.current?.showModal()}
        type="button"
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
        </svg>
      </button>
      <dialog
        aria-label="Navigation"
        className="nav-drawer"
        id="nav-drawer"
        onClick={(event) => {
          // A click on the backdrop targets the dialog element itself.
          if (event.target === event.currentTarget) close();
        }}
        ref={dialogRef}
      >
        <div className="nav-drawer__header">
          <span className="nav-drawer__title">Menu</span>
          <button aria-label="Close navigation menu" className="qh-icon-button" onClick={close} type="button">
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
            </svg>
          </button>
        </div>
        <nav aria-label="Site">
          <ul className="nav-drawer__list">
            {links.map((link) => (
              <li key={link.href}>
                <Link className="nav-drawer__link" href={link.href} onClick={close}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          {secondaryLinks.length > 0 ? (
            <ul className="nav-drawer__list nav-drawer__list--secondary">
              {secondaryLinks.map((link) => (
                <li key={link.href}>
                  <Link className="nav-drawer__link" href={link.href} onClick={close}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </nav>
      </dialog>
    </>
  );
}
