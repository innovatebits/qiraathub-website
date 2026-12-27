/**
 * HTTP security headers, including a Content Security Policy.
 *
 * Pages are statically rendered, so a per-request script nonce is not possible; scripts therefore allow
 * 'unsafe-inline' for Next.js hydration data. Every other directive is as tight as the app allows.
 *
 * Checked 2026-12-15 (Next experimental `sri` + a report-only policy without 'unsafe-inline', on a production
 * build of /surah/1): SRI only adds `integrity` to the 8 external scripts. 14 inline scripts remained (theme
 * init and `self.__next_f.push(...)` RSC payload chunks) and each was reported with its own hash, and the
 * payload hashes differ per page, so a static header cannot list them. Dropping 'unsafe-inline' needs
 * per-request nonces, which makes every page dynamic and gives up static/ISR caching. Revisit if Next adds
 * hash support for inline hydration data.
 * Allowed third-party origins are exactly those the app uses:
 *   - Supabase (account API, from NEXT_PUBLIC_SUPABASE_URL)
 *   - Cloudflare Turnstile (contact form) and Cloudflare Web Analytics (optional)
 *   - the recitation audio CDN
 *
 * `form-action` is `'self'` plus the Supabase origin (Phase 2B, ADR-025): every form posts to a server
 * action on this origin, and the OAuth action's redirect to Supabase Auth is the one cross-origin hop a
 * form submission can trigger; the provider hop after that is a Supabase redirect, not a form action.
 *
 * Rollback: set CSP_MODE=report-only at build time to ship the policy as report-only without code changes.
 */

export const AUDIO_ORIGIN = "https://cdn.islamic.network";
export const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";
export const ANALYTICS_SCRIPT_ORIGIN = "https://static.cloudflareinsights.com";
export const ANALYTICS_CONNECT_ORIGIN = "https://cloudflareinsights.com";

export type SecurityHeaderOptions = {
  /** Value of NEXT_PUBLIC_SUPABASE_URL, if configured. Only its origin is used. */
  supabaseUrl?: string;
  /** Development needs eval and websockets for fast refresh. Never true in production builds. */
  isDevelopment?: boolean;
  /** Ship the CSP as report-only (no enforcement). */
  reportOnly?: boolean;
};

export function originOf(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export function buildContentSecurityPolicy({ supabaseUrl, isDevelopment = false }: SecurityHeaderOptions = {}): string {
  const supabase = originOf(supabaseUrl);
  const scriptSrc = ["'self'", "'unsafe-inline'", TURNSTILE_ORIGIN, ANALYTICS_SCRIPT_ORIGIN];
  if (isDevelopment) scriptSrc.push("'unsafe-eval'");

  const connectSrc = ["'self'", ANALYTICS_CONNECT_ORIGIN];
  if (supabase) connectSrc.push(supabase);

  const formAction = ["'self'"];
  if (supabase) formAction.push(supabase);
  if (isDevelopment) connectSrc.push("ws:", "wss:");

  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": scriptSrc,
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'", "data:"],
    "connect-src": connectSrc,
    "media-src": ["'self'", "blob:", AUDIO_ORIGIN],
    "frame-src": [TURNSTILE_ORIGIN],
    "worker-src": ["'self'"],
    "manifest-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "frame-ancestors": ["'none'"],
    "form-action": formAction,
  };

  const policy = Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
  return isDevelopment ? policy : `${policy}; upgrade-insecure-requests`;
}

export function buildSecurityHeaders(options: SecurityHeaderOptions = {}): { key: string; value: string }[] {
  const headers = [
    {
      key: options.reportOnly ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy",
      value: buildContentSecurityPolicy(options),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ];
  // Strict-Transport-Security only makes sense over HTTPS, so skip it in development.
  if (!options.isDevelopment) headers.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
  return headers;
}
