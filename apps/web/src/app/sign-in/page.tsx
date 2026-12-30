import type { Metadata } from "next";
import Link from "next/link";
import { noIndex } from "@/lib/site/seo";
import { verifyEmailOtpAction } from "@/app/actions/auth";
import { SignInCard } from "@/components/auth/SignInCard";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { featureFlags } from "@/lib/features/features";
import { siteConfig } from "@/lib/site/site-config";
import { getEnabledSocialAuthProviders } from "./providers";

export const metadata: Metadata = {
  robots: noIndex,
  title: "Sign in",
  description: `Sign in to manage your ${siteConfig.name} profile and personal reading data.`,
};

const errorMessages: Record<string, string> = {
  auth: "Your session could not be verified. Please sign in again.",
  oauth: "Social sign-in could not be completed. Please try again.",
  setup: "Sign-in is not available right now. Please try again later.",
  "method-disabled": "That sign-in method is not available.",
  "password-reset": "Your password could not be updated. Request another reset link and try again.",
  "invalid-input": "Check the email address and password or verification code.",
  credentials: "The email address or password is incorrect.",
  signup: "Your account could not be created. Check the details and try again.",
  email: "The email could not be sent. Please try again later.",
  "rate-limit": "Too many attempts right now. Please wait a few minutes and try again.",
  otp: "The verification code is invalid or expired. Request a new code and try again.",
};

const noticeMessages: Record<string, string> = {
  "signed-out": "You have been signed out.",
  "account-deleted": "Your account and personal data have been deleted.",
  "check-email": "Check your email to confirm your account, then return here to sign in.",
  "password-reset-sent": "If an account exists for that address, a password reset email has been sent.",
};

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const providers = getEnabledSocialAuthProviders();
  const errorMessage = params.error ? errorMessages[params.error] : undefined;
  const noticeMessage = params.notice ? noticeMessages[params.notice] : undefined;
  const methods = {
    magicLink: featureFlags.authMagicLink,
    otp: featureFlags.authEmailOtp,
    password: featureFlags.authEmailPassword,
    passwordReset: featureFlags.authPasswordReset && featureFlags.authEmailPassword,
  };
  const anyMethod = providers.length > 0 || methods.magicLink || methods.otp || methods.password;

  return (
    <main id="main-content" className="auth-page">
      <div className="auth-stack">
        {errorMessage ? <p className="auth-banner auth-banner--error" role="alert">{errorMessage}</p> : null}
        {noticeMessage ? <p className="auth-banner" role="status">{noticeMessage}</p> : null}

        {!configured ? (
          <>
            <h1 className="auth-card__title">Sign in</h1>
            <p className="auth-banner auth-banner--warn" role="status">Sign-in is not available right now. Please try again later.</p>
          </>
        ) : params.notice === "magic-link-sent" ? (
          <section className="auth-card panel" aria-labelledby="auth-check-title">
            <h1 className="auth-card__title" id="auth-check-title">Check your email</h1>
            <p className="auth-card__lead">We sent you a sign-in link. Open it in this browser to finish signing in. It can take a minute to arrive, so check your spam folder too.</p>
            <Link className="button-secondary" href="/sign-in">Use a different email</Link>
          </section>
        ) : params.notice === "otp-sent" ? (
          <section className="auth-card panel" aria-labelledby="auth-code-title">
            <h1 className="auth-card__title" id="auth-code-title">Enter your code</h1>
            <p className="auth-card__lead" role="status">A verification code has been sent to your email. Enter it below.</p>
            <form action={verifyEmailOtpAction} className="auth-form">
              <div className="auth-field"><label htmlFor="otp-email">Email</label><input autoComplete="email" id="otp-email" name="email" required type="email" /></div>
              <div className="auth-field"><label htmlFor="otp-token">Email code</label><input autoComplete="one-time-code" id="otp-token" inputMode="numeric" maxLength={8} minLength={6} name="token" required /></div>
              <button className="button-primary" type="submit">Verify code</button>
              <div className="auth-links"><Link className="auth-link" href="/sign-in">Send a new code</Link></div>
            </form>
          </section>
        ) : anyMethod ? (
          <SignInCard methods={methods} providers={providers.map(({ id, name }) => ({ id, name }))} />
        ) : (
          <>
            <h1 className="auth-card__title">Sign in</h1>
            <p className="auth-banner" role="status">All sign-in methods are disabled. Quran reading remains available without an account.</p>
          </>
        )}
      </div>
    </main>
  );
}
