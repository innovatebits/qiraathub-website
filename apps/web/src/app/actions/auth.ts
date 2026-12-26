"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getOAuthCallbackUrl } from "@/lib/auth/auth-oauth";
import { isFeatureEnabled } from "@/lib/features/features";
import { describeAuthError, isRateLimited } from "@/lib/auth/auth-errors";
import { failureRateLimitByIp, rateLimitByIp } from "@/lib/platform/client-ip";
import { logEvent } from "@/lib/platform/observability";
import { isSocialAuthProvider } from "../sign-in/providers";

function value(formData: FormData, name: string) {
  const field = formData.get(name);
  return typeof field === "string" ? field.trim() : "";
}

function rawValue(formData: FormData, name: string) {
  const field = formData.get(name);
  return typeof field === "string" ? field : "";
}

function validEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) && email.length <= 254;
}

function getCallbackUrl() {
  const url = getOAuthCallbackUrl(process.env.NEXT_PUBLIC_APP_URL);
  if (!url) redirect("/sign-in?error=setup");
  return url;
}

/**
 * Logs a failed Auth call (code and status only, never the email) and redirects. Rate limiting gets its own
 * message so a person is not told their details are wrong when the project is simply throttling email.
 */
function failAuth(action: string, error: unknown, fallbackCode: string): never {
  const described = describeAuthError(error);
  logEvent(isRateLimited(error) ? "error" : "warn", "auth.action_failed", {
    action,
    code: described.code,
    status: described.status,
  });
  redirect(isRateLimited(error) ? "/sign-in?error=rate-limit" : `/sign-in?error=${fallbackCode}`);
}

function requireAuthSetup() {
  if (!isSupabaseConfigured()) redirect("/sign-in?error=setup");
}

/** App-level abuse brake in front of Supabase Auth limits (ADR-025). */
async function requireRateLimit(bucket: "authSignup" | "authEmail") {
  const result = await rateLimitByIp(bucket);
  if (!result.allowed) redirect("/sign-in?error=rate-limit");
}

export async function signInWithProviderAction(formData: FormData) {
  requireAuthSetup();
  await requireRateLimit("authSignup");
  const provider = value(formData, "provider");
  if (!isSocialAuthProvider(provider)) redirect("/sign-in?error=method-disabled");

  const redirectTo = getCallbackUrl();
  let authorizationUrl: string | null = null;
  try {
    const client = await createClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });
    if (!error) authorizationUrl = data.url;
  } catch {
    redirect("/sign-in?error=oauth");
  }
  if (!authorizationUrl) redirect("/sign-in?error=oauth");
  redirect(authorizationUrl);
}

export async function signInWithPasswordAction(formData: FormData) {
  requireAuthSetup();
  if (!isFeatureEnabled("authEmailPassword")) redirect("/sign-in?error=method-disabled");
  const email = value(formData, "email").toLowerCase();
  const password = rawValue(formData, "password");
  if (!validEmail(email) || !password) redirect("/sign-in?error=invalid-input");
  // Failure-counted (ADR-025 amendment): only wrong credentials consume
  // the bucket; a success clears it. Attempt counting locked out
  // legitimate sign-ins sharing one IP.
  const gate = await failureRateLimitByIp("authPassword");
  if (!gate.allowed) redirect("/sign-in?error=rate-limit");

  let failed = false;
  let failure: unknown = null;
  try {
    const client = await createClient();
    const { error } = await client.auth.signInWithPassword({ email, password });
    failed = Boolean(error);
    failure = error;
  } catch (error) {
    failed = true;
    failure = error;
  }
  if (failed) {
    gate.recordFailure();
    failAuth("sign-in", failure, "credentials");
  }
  gate.clear();
  redirect("/account");
}

export async function signUpWithPasswordAction(formData: FormData) {
  requireAuthSetup();
  await requireRateLimit("authSignup");
  if (!isFeatureEnabled("authEmailPassword")) redirect("/sign-in?error=method-disabled");
  const email = value(formData, "email").toLowerCase();
  const password = rawValue(formData, "password");
  if (!validEmail(email) || password.length < 8) redirect("/sign-in?error=invalid-input");

  const emailRedirectTo = getCallbackUrl();
  let failed = false;
  let failure: unknown = null;
  let hasSession = false;
  try {
    const client = await createClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo },
    });
    failed = Boolean(error);
    failure = error;
    hasSession = Boolean(data.session);
  } catch (error) {
    failed = true;
    failure = error;
  }
  if (failed) failAuth("sign-up", failure, "signup");
  redirect(hasSession ? "/account" : "/sign-in?notice=check-email");
}

export async function sendEmailOtpAction(formData: FormData) {
  requireAuthSetup();
  await requireRateLimit("authEmail");
  if (!isFeatureEnabled("authEmailOtp")) redirect("/sign-in?error=method-disabled");
  const email = value(formData, "email").toLowerCase();
  if (!validEmail(email)) redirect("/sign-in?error=invalid-input");

  const emailRedirectTo = getCallbackUrl();
  let failed = false;
  let failure: unknown = null;
  try {
    const client = await createClient();
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo, shouldCreateUser: true },
    });
    failed = Boolean(error);
    failure = error;
  } catch (error) {
    failed = true;
    failure = error;
  }
  if (failed) failAuth("send-otp", failure, "email");
  redirect("/sign-in?notice=otp-sent");
}

export async function verifyEmailOtpAction(formData: FormData) {
  requireAuthSetup();
  if (!isFeatureEnabled("authEmailOtp")) redirect("/sign-in?error=method-disabled");
  const email = value(formData, "email").toLowerCase();
  const token = value(formData, "token").replace(/\s+/gu, "");
  if (!validEmail(email) || !/^\d{6,8}$/u.test(token)) redirect("/sign-in?error=invalid-input");
  const gate = await failureRateLimitByIp("authPassword");
  if (!gate.allowed) redirect("/sign-in?error=rate-limit");

  let failed = false;
  try {
    const client = await createClient();
    const { error } = await client.auth.verifyOtp({ email, token, type: "email" });
    failed = Boolean(error);
  } catch {
    failed = true;
  }
  if (failed) {
    gate.recordFailure();
    redirect("/sign-in?error=otp");
  }
  gate.clear();
  redirect("/account");
}

export async function sendMagicLinkAction(formData: FormData) {
  requireAuthSetup();
  await requireRateLimit("authEmail");
  if (!isFeatureEnabled("authMagicLink")) redirect("/sign-in?error=method-disabled");
  const email = value(formData, "email").toLowerCase();
  if (!validEmail(email)) redirect("/sign-in?error=invalid-input");

  const emailRedirectTo = getCallbackUrl();
  let failed = false;
  let failure: unknown = null;
  try {
    const client = await createClient();
    const { error } = await client.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo,
        shouldCreateUser: true,
      },
    });
    failed = Boolean(error);
    failure = error;
  } catch (error) {
    failed = true;
    failure = error;
  }
  if (failed) failAuth("send-magic-link", failure, "email");
  redirect("/sign-in?notice=magic-link-sent");
}

export async function sendPasswordResetAction(formData: FormData) {
  requireAuthSetup();
  await requireRateLimit("authEmail");
  if (!isFeatureEnabled("authPasswordReset") || !isFeatureEnabled("authEmailPassword")) {
    redirect("/sign-in?error=method-disabled");
  }
  const email = value(formData, "email").toLowerCase();
  if (!validEmail(email)) redirect("/sign-in?error=invalid-input");

  const resetUrl = new URL(getCallbackUrl());
  resetUrl.searchParams.set("next", "/reset-password");
  let failed = false;
  let failure: unknown = null;
  try {
    const client = await createClient();
    const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: resetUrl.toString() });
    failed = Boolean(error);
    failure = error;
  } catch (error) {
    failed = true;
    failure = error;
  }
  if (failed) failAuth("password-reset", failure, "email");
  redirect("/sign-in?notice=password-reset-sent");
}

export async function updatePasswordAction(formData: FormData) {
  requireAuthSetup();
  if (!isFeatureEnabled("authPasswordReset") || !isFeatureEnabled("authEmailPassword")) {
    redirect("/sign-in?error=method-disabled");
  }
  const password = rawValue(formData, "password");
  if (password.length < 8) redirect("/reset-password?error=invalid-input");

  const client = await createClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) redirect("/sign-in?error=auth");

  let failed = false;
  try {
    const { error } = await client.auth.updateUser({ password });
    failed = Boolean(error);
  } catch {
    failed = true;
  }
  if (failed) redirect("/reset-password?error=reset");
  redirect("/account?notice=password-updated");
}

export async function signOutAction() {
  requireAuthSetup();
  const client = await createClient();
  await client.auth.signOut();
  redirect("/sign-in?notice=signed-out");
}
