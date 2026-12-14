import { z } from "zod";

export const contactCategories = [
  { value: "quran-text", label: "Error in the Quran text" },
  {
    value: "translation",
    label: "Error in a translation, transliteration or tafsir",
  },
  { value: "audio", label: "Problem with recitation audio" },
  { value: "content-rights", label: "Content rights or attribution concern" },
  { value: "bug", label: "Bug or technical problem" },
  { value: "other", label: "Something else" },
] as const;

const categoryValues = contactCategories.map((category) => category.value) as [
  (typeof contactCategories)[number]["value"],
  ...(typeof contactCategories)[number]["value"][],
];

const optionalNumber = (max: number) =>
  z
    .string()
    .trim()
    .transform((value) => (value === "" ? null : Number(value)))
    .refine(
      (value) =>
        value === null ||
        (Number.isInteger(value) && value >= 1 && value <= max),
      {
        message: "Enter a valid number.",
      },
    );

export const contactSchema = z.object({
  category: z.enum(categoryValues, { message: "Choose a topic." }),
  surah: optionalNumber(114),
  ayah: optionalNumber(286),
  edition: z
    .string()
    .trim()
    .max(120, "Keep this under 120 characters.")
    .transform((value) => (value === "" ? null : value)),
  message: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters.")
    .max(4000, "Please keep this under 4000 characters."),
  email: z
    .string()
    .trim()
    .max(254, "That email address is too long.")
    .refine(
      (value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value),
      "Enter a valid email address.",
    )
    .transform((value) => (value === "" ? null : value)),
});

export type ContactInput = z.infer<typeof contactSchema>;

export type ContactFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Partial<Record<keyof ContactInput, string>>;
};

export function parseContactForm(formData: FormData) {
  const read = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  const result = contactSchema.safeParse({
    category: read("category"),
    surah: read("surah"),
    ayah: read("ayah"),
    edition: read("edition"),
    message: read("message"),
    email: read("email"),
  });
  if (result.success) return { success: true as const, data: result.data };

  const fieldErrors: NonNullable<ContactFormState["fieldErrors"]> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0] as keyof ContactInput | undefined;
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { success: false as const, fieldErrors };
}

/** Salted SHA-256 of the client address, used only for best-effort flood limiting. Never stores the raw IP. */
export async function hashClient(
  address: string | null,
  salt: string,
): Promise<string | null> {
  if (!address) return null;
  const bytes = new TextEncoder().encode(`${salt}:${address}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

/** Shortest secret accepted as a hashing salt. Anything shorter (including empty) is treated as unset. */
export const MIN_CONTACT_HASH_SALT_LENGTH = 16;

/**
 * The salt for hashClient, or null when none is configured.
 *
 * A public default salt would make the stored hash of a (small) IP address space reversible by brute
 * force, so without a real secret no client identifier is derived or stored. The global flood cap in
 * the database still applies; only the per-client cap is skipped.
 */
export function resolveContactHashSalt(
  value: string | undefined,
): string | null {
  const salt = value?.trim();
  return salt && salt.length >= MIN_CONTACT_HASH_SALT_LENGTH ? salt : null;
}

export const TURNSTILE_ACTION = "contact";

/** Hostnames allowed to serve the widget: the site's own host (with and without www); localhost only outside production. */
export function turnstileHostnames(
  siteUrl: string,
  nodeEnv: string | undefined,
): string[] {
  const host = new URL(siteUrl).hostname;
  const names = [host, host.startsWith("www.") ? host.slice(4) : `www.${host}`];
  if (nodeEnv !== "production") names.push("localhost");
  return names;
}

export type TurnstileResult = "passed" | "failed" | "unavailable";

/**
 * Verifies a Turnstile token. Fails closed: a missing secret or network error is "unavailable", never "passed".
 */
export type TurnstileExpectations = {
  /** The data-action the widget was rendered with; a mismatch means the token was issued for another form. */
  action?: string;
  /** Hostnames allowed to have served the widget. */
  hostnames?: readonly string[];
};

const turnstileResponseSchema = z.object({
  success: z.boolean().optional(),
  action: z.string().optional(),
  hostname: z.string().optional(),
});

export async function verifyTurnstile(
  token: string,
  secret: string | undefined,
  remoteIp: string | null,
  fetchImpl: typeof fetch = fetch,
  expected: TurnstileExpectations = {},
): Promise<TurnstileResult> {
  if (!secret) return "unavailable";
  if (!token) return "failed";
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (remoteIp) body.set("remoteip", remoteIp);
    const response = await fetchImpl(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
      },
    );
    if (!response.ok) return "unavailable";
    // An unrecognised body means Turnstile is not answering normally; treat it like an outage, not a pass.
    const parsed = turnstileResponseSchema.safeParse(await response.json());
    if (!parsed.success) return "unavailable";
    const result = parsed.data;
    if (result.success !== true) return "failed";
    if (expected.action && result.action !== expected.action) return "failed";
    if (
      expected.hostnames?.length &&
      !expected.hostnames.includes(result.hostname ?? "")
    )
      return "failed";
    return "passed";
  } catch {
    return "unavailable";
  }
}
