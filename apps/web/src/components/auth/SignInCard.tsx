"use client";

import { useId, useState } from "react";
import {
  sendEmailOtpAction,
  sendMagicLinkAction,
  sendPasswordResetAction,
  signInWithPasswordAction,
  signInWithProviderAction,
  signUpWithPasswordAction,
} from "@/app/actions/auth";

export type SignInMethods = Readonly<{
  magicLink: boolean;
  otp: boolean;
  password: boolean;
  passwordReset: boolean;
}>;

type Tab = "magic-link" | "password" | "code";
type PasswordMode = "sign-in" | "sign-up" | "reset";

const TAB_LABEL: Record<Tab, string> = { "magic-link": "Magic link", password: "Password", code: "Email code" };

function EmailField({ label = "Email" }: Readonly<{ label?: string }>) {
  const id = useId();
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input autoComplete="email" id={id} inputMode="email" name="email" placeholder="you@example.com" required type="email" />
    </div>
  );
}

function PasswordField({ label, autoComplete, minLength }: Readonly<{ label: string; autoComplete: string; minLength?: number }>) {
  const id = useId();
  return (
    <div className="auth-field">
      <label htmlFor={id}>{label}</label>
      <input autoComplete={autoComplete} id={id} minLength={minLength} name="password" required type="password" />
    </div>
  );
}

/**
 * The sign-in card: social providers, then one email method at a time (magic link, password, email code).
 * Every method is a plain form that posts to a server action, so the actions, validation and redirects are
 * unchanged. Only the tab switching needs JavaScript.
 */
export function SignInCard({ methods, providers }: Readonly<{ methods: SignInMethods; providers: readonly { id: string; name: string }[] }>) {
  const tabs: Tab[] = [
    ...(methods.magicLink ? (["magic-link"] as const) : []),
    ...(methods.password ? (["password"] as const) : []),
    ...(methods.otp ? (["code"] as const) : []),
  ];
  const [tab, setTab] = useState<Tab | undefined>(tabs[0]);
  const [mode, setMode] = useState<PasswordMode>("sign-in");
  const tabsId = useId();

  return (
    <div className="auth-card panel">
      <h1 className="auth-card__title">Sign in</h1>
      <p className="auth-card__lead">Save bookmarks, notes and your reading progress to your account.</p>

      {providers.length ? (
        <div className="auth-providers">
          {providers.map(({ id, name }) => (
            <form action={signInWithProviderAction} key={id}>
              <input name="provider" type="hidden" value={id} />
              <button className="button-secondary auth-provider" type="submit">Continue with {name}</button>
            </form>
          ))}
        </div>
      ) : null}

      {providers.length && tabs.length ? <div aria-hidden="true" className="auth-divider"><span>or</span></div> : null}

      {tabs.length > 1 ? (
        <div aria-label="Sign-in method" className="auth-tabs" role="tablist">
          {tabs.map((item) => (
            <button
              aria-controls={`${tabsId}-${item}`}
              aria-selected={tab === item}
              className="auth-tab"
              id={`${tabsId}-tab-${item}`}
              key={item}
              onClick={() => setTab(item)}
              role="tab"
              type="button"
            >
              {TAB_LABEL[item]}
            </button>
          ))}
        </div>
      ) : null}

      {tab === "magic-link" ? (
        <form action={sendMagicLinkAction} aria-labelledby={`${tabsId}-tab-magic-link`} className="auth-form" id={`${tabsId}-magic-link`} role={tabs.length > 1 ? "tabpanel" : undefined}>
          <EmailField />
          <p className="auth-hint">We will email you a link. Open it in this browser to sign in. No password needed, and new addresses get an account automatically.</p>
          <button className="button-primary" type="submit">Email me a sign-in link</button>
        </form>
      ) : null}

      {tab === "code" ? (
        <form action={sendEmailOtpAction} aria-labelledby={`${tabsId}-tab-code`} className="auth-form" id={`${tabsId}-code`} role={tabs.length > 1 ? "tabpanel" : undefined}>
          <EmailField />
          <p className="auth-hint">We will email you a one-time code to type in on the next screen.</p>
          <button className="button-primary" type="submit">Send code</button>
        </form>
      ) : null}

      {tab === "password" && mode === "sign-in" ? (
        <form action={signInWithPasswordAction} aria-labelledby={`${tabsId}-tab-password`} className="auth-form" id={`${tabsId}-password`} role={tabs.length > 1 ? "tabpanel" : undefined}>
          <EmailField />
          <PasswordField autoComplete="current-password" label="Password" />
          <button className="button-primary" type="submit">Sign in</button>
          <div className="auth-links">
            {methods.passwordReset ? <button className="auth-link" onClick={() => setMode("reset")} type="button">Forgot password?</button> : <span />}
            <button className="auth-link" onClick={() => setMode("sign-up")} type="button">Create an account</button>
          </div>
        </form>
      ) : null}

      {tab === "password" && mode === "sign-up" ? (
        <form action={signUpWithPasswordAction} className="auth-form">
          <EmailField />
          <PasswordField autoComplete="new-password" label="Password (at least 8 characters)" minLength={8} />
          <button className="button-primary" type="submit">Create account</button>
          <div className="auth-links">
            <button className="auth-link" onClick={() => setMode("sign-in")} type="button">I already have an account</button>
          </div>
        </form>
      ) : null}

      {tab === "password" && mode === "reset" ? (
        <form action={sendPasswordResetAction} className="auth-form">
          <EmailField />
          <p className="auth-hint">Enter your email and we will send a link to choose a new password.</p>
          <button className="button-primary" type="submit">Send reset link</button>
          <div className="auth-links">
            <button className="auth-link" onClick={() => setMode("sign-in")} type="button">Back to sign in</button>
          </div>
        </form>
      ) : null}

      <p className="auth-footnote">You can read the Quran and browse public content without signing in.</p>
    </div>
  );
}
