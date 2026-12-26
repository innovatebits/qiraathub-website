"use client";

import Link from "next/link";
import { useId, useRef, type KeyboardEvent } from "react";
import { SignOutForm } from "@/components/account/SignOutForm";
import { useAuthSession } from "@/lib/auth/use-auth-session";
import type { NavLink } from "@/lib/site/site-config";

/**
 * Header account control. Signed out: a "Sign in" link. Signed in: an avatar button that opens a menu with the
 * account links and Log out. Display state comes from the browser session (see useAuthSession); nothing here
 * grants access.
 */
export function AccountMenu({ links, signInAvailable }: Readonly<{ links: readonly NavLink[]; signInAvailable: boolean }>) {
  const session = useAuthSession();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);

  if (session.status === "loading") return <span aria-hidden="true" className="qh-account-placeholder" />;

  if (session.status === "out") {
    return signInAvailable ? (
      <Link className="qh-text-action" href="/sign-in">
        Sign in
      </Link>
    ) : null;
  }

  const initial = (session.email?.trim()[0] ?? "?").toUpperCase();

  function close() {
    menuRef.current?.hidePopover();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
    if (!items.length) return;
    event.preventDefault();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = event.key === "ArrowDown" ? (index + 1) % items.length : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  }

  return (
    <>
      <button
        aria-label="Account menu"
        className="qh-avatar"
        popoverTarget={menuId}
        type="button"
      >
        {initial}
      </button>
      <div
        className="account-menu"
        id={menuId}
        onKeyDown={onKeyDown}
        onToggle={(event) => {
          if ((event.nativeEvent as ToggleEvent).newState === "open") {
            menuRef.current?.querySelector<HTMLElement>("a[href]")?.focus();
          }
        }}
        popover="auto"
        ref={menuRef}
      >
        {session.email ? <p className="account-menu__email">{session.email}</p> : null}
        <nav aria-label="Account">
          <ul className="account-menu__list">
            {links.map((link) => (
              <li key={link.href}>
                <Link className="account-menu__item" href={link.href} onClick={close}>
                  {link.label}
                </Link>
              </li>
            ))}
            <li>
              <SignOutForm buttonClassName="account-menu__item account-menu__item--button" label="Log out" ownerId={session.userId} />
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}
