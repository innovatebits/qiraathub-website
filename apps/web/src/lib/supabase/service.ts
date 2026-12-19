import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@qiraathub/database";

/**
 * A Supabase client that holds the service-role key, which bypasses RLS on every table.
 *
 * Server-only: import it from server actions and route handlers, never from a client component, and set the
 * key as a Worker secret, never as a NEXT_PUBLIC_ variable. Keep its use to calls that cannot be made with
 * a visitor's own session (today: submitting a contact report after Turnstile has passed).
 *
 * Returns null when the key or URL is not set, so callers can fail closed.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;

  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
