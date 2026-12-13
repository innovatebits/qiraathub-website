"use server";

import { headers } from "next/headers";
import {
  hashClient,
  parseContactForm,
  resolveContactHashSalt,
  TURNSTILE_ACTION,
  turnstileHostnames,
  verifyTurnstile,
  type ContactFormState,
} from "@/lib/contact";
import { isFeatureEnabled } from "@/lib/features";
import { siteUrl } from "@/lib/site-config";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

const unavailable: ContactFormState = {
  status: "error",
  message:
    "The contact form is temporarily unavailable. Please try again later.",
};

export async function submitContactAction(
  _previous: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  if (!isFeatureEnabled("pageContact")) return unavailable;

  // Honeypot: real users never see or fill this field. Pretend success so bots learn nothing.
  const honeypot = formData.get("website");
  if (typeof honeypot === "string" && honeypot.trim() !== "")
    return { status: "success" };

  const parsed = parseContactForm(formData);
  if (!parsed.success) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: parsed.fieldErrors,
    };
  }

  if (!isSupabaseConfigured()) return unavailable;

  const requestHeaders = await headers();
  const forwarded =
    requestHeaders.get("cf-connecting-ip") ??
    requestHeaders.get("x-forwarded-for");
  const address = forwarded?.split(",")[0]?.trim() || null;

  const token = formData.get("cf-turnstile-response");
  const verification = await verifyTurnstile(
    typeof token === "string" ? token : "",
    process.env.TURNSTILE_SECRET_KEY,
    address,
    fetch,
    {
      action: TURNSTILE_ACTION,
      hostnames: turnstileHostnames(siteUrl, process.env.NODE_ENV),
    },
  );
  if (verification === "unavailable") return unavailable;
  if (verification === "failed") {
    return {
      status: "error",
      message: "We could not verify that you are human. Please try again.",
    };
  }

  const salt = resolveContactHashSalt(process.env.CONTACT_HASH_SALT);
  const clientHash = salt ? await hashClient(address, salt) : null;

  const supabase = await createClient();
  const { data } = parsed;
  const { error } = await supabase.rpc("submit_contact_report", {
    p_category: data.category,
    p_surah_number: data.surah,
    p_ayah_number: data.ayah,
    p_edition: data.edition,
    p_message: data.message,
    p_reply_email: data.email,
    p_client_hash: clientHash,
  });

  if (error) {
    if (error.message.includes("rate_limited")) {
      return {
        status: "error",
        message: "Too many submissions right now. Please try again later.",
      };
    }
    return unavailable;
  }

  return { status: "success" };
}
