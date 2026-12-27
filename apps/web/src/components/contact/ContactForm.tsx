"use client";

import Script from "next/script";
import { useActionState } from "react";
import { submitContactAction } from "@/app/actions/contact";
import { contactCategories, TURNSTILE_ACTION, type ContactFormState } from "@/lib/site/contact";

const initialState: ContactFormState = { status: "idle" };
const fieldClass =
  "mt-1 w-full field px-3 py-2.5 text-sm text-[var(--green)]";

export type ContactTopic = Readonly<{ value: (typeof contactCategories)[number]["value"]; label: string }>;

/**
 * `topics` lets a page offer a subset of the categories, or word them differently (the Feedback page does).
 * Only the stored values matter to the server, which still validates against the full category list.
 */
export function ContactForm({
  turnstileSiteKey,
  topics = contactCategories,
}: Readonly<{ turnstileSiteKey?: string | undefined; topics?: readonly ContactTopic[] }>) {
  const [state, formAction, pending] = useActionState(submitContactAction, initialState);
  const errors = state.fieldErrors ?? {};

  if (state.status === "success") {
    return (
      <p className="panel p-5 text-sm leading-6 text-[var(--green)]" role="status">
        Thank you. Your message has been received. If you included an email address, we may use it to reply.
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message ? (
        <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950" role="alert">
          {state.message}
        </p>
      ) : null}

      <div>
        <label className="text-sm font-medium text-[var(--green)]" htmlFor="contact-category">
          Topic
        </label>
        <select aria-describedby={errors.category ? "contact-category-error" : undefined} aria-invalid={errors.category ? true : undefined} className={fieldClass} defaultValue="" id="contact-category" name="category" required>
          <option disabled value="">
            Choose a topic
          </option>
          {topics.map((category) => (
            <option key={category.value} value={category.value}>
              {category.label}
            </option>
          ))}
        </select>
        {errors.category ? <p className="mt-1 text-xs text-red-700" id="contact-category-error">{errors.category}</p> : null}
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="text-sm font-medium text-[var(--green)]">Where is it? (optional)</legend>
        <div>
          <label className="text-xs text-[var(--muted)]" htmlFor="contact-surah">Surah (1–114)</label>
          <input aria-describedby={errors.surah ? "contact-surah-error" : undefined} aria-invalid={errors.surah ? true : undefined} className={fieldClass} id="contact-surah" inputMode="numeric" name="surah" />
          {errors.surah ? <p className="mt-1 text-xs text-red-700" id="contact-surah-error">{errors.surah}</p> : null}
        </div>
        <div>
          <label className="text-xs text-[var(--muted)]" htmlFor="contact-ayah">Ayah</label>
          <input aria-describedby={errors.ayah ? "contact-ayah-error" : undefined} aria-invalid={errors.ayah ? true : undefined} className={fieldClass} id="contact-ayah" inputMode="numeric" name="ayah" />
          {errors.ayah ? <p className="mt-1 text-xs text-red-700" id="contact-ayah-error">{errors.ayah}</p> : null}
        </div>
        <div>
          <label className="text-xs text-[var(--muted)]" htmlFor="contact-edition">Edition or reciter</label>
          <input aria-describedby={errors.edition ? "contact-edition-error" : undefined} aria-invalid={errors.edition ? true : undefined} className={fieldClass} id="contact-edition" maxLength={120} name="edition" />
          {errors.edition ? <p className="mt-1 text-xs text-red-700" id="contact-edition-error">{errors.edition}</p> : null}
        </div>
      </fieldset>

      <div>
        <label className="text-sm font-medium text-[var(--green)]" htmlFor="contact-message">
          Message
        </label>
        <textarea aria-describedby={errors.message ? "contact-message-error" : undefined} aria-invalid={errors.message ? true : undefined} className={fieldClass} id="contact-message" maxLength={4000} name="message" required rows={6} />
        {errors.message ? <p className="mt-1 text-xs text-red-700" id="contact-message-error">{errors.message}</p> : null}
      </div>

      <div>
        <label className="text-sm font-medium text-[var(--green)]" htmlFor="contact-email">
          Email for a reply (optional)
        </label>
        <input aria-describedby={errors.email ? "contact-email-error" : undefined} aria-invalid={errors.email ? true : undefined} autoComplete="email" className={fieldClass} id="contact-email" maxLength={254} name="email" type="email" />
        {errors.email ? <p className="mt-1 text-xs text-red-700" id="contact-email-error">{errors.email}</p> : null}
        <p className="mt-1 text-xs text-[var(--muted)]">Used only to reply to this message. See our Privacy Policy.</p>
      </div>

      {/* Honeypot: hidden from people and assistive technology. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="contact-website">Leave this empty</label>
        <input autoComplete="off" id="contact-website" name="website" tabIndex={-1} type="text" />
      </div>

      {turnstileSiteKey ? (
        <>
          <Script async defer src="https://challenges.cloudflare.com/turnstile/v0/api.js" />
          <div className="cf-turnstile" data-action={TURNSTILE_ACTION} data-sitekey={turnstileSiteKey} />
        </>
      ) : null}

      <button
        className="button-primary disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
