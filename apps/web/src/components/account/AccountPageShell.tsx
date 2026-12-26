import Link from "next/link";
import type { ReactNode } from "react";
import type { AccountGate } from "@/lib/auth/account-gate";

/**
 * Shared frame for the account pages: a tinted banner with the page title, then either the page or the reason it
 * cannot be shown (not configured / signed out). Children render only for a verified signed-in user.
 */
export function AccountPageShell({
  title,
  gate,
  signedOutText,
  width = "wide",
  children,
}: Readonly<{ title: string; gate: AccountGate; signedOutText: string; width?: "wide" | "narrow"; children: ReactNode }>) {
  return (
    <>
      <div className="account-banner">
        <h1 className="account-banner__title">{title}</h1>
      </div>
      <main className={`account-main account-main--${width}`} id="main-content">
        {gate.kind === "not-configured" ? (
          <p className="auth-banner auth-banner--warn" role="status">
            Account features are not available right now. Please try again later.
          </p>
        ) : gate.kind === "signed-out" ? (
          <div className="panel account-empty">
            {gate.signInAvailable ? (
              <>
                <p>{signedOutText}</p>
                <Link className="button-primary" href="/sign-in">
                  Sign in
                </Link>
              </>
            ) : (
              <p role="status">Sign-in methods are not currently available. The Quran reader remains available without an account.</p>
            )}
          </div>
        ) : (
          children
        )}
      </main>
    </>
  );
}
