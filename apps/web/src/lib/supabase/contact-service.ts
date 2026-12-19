import "server-only";
import { createServiceClient } from "./service";

export type ContactReportInput = {
  category: string;
  surahNumber: number | null;
  ayahNumber: number | null;
  edition: string | null;
  message: string;
  replyEmail: string | null;
  clientHash: string | null;
};

/**
 * The single sanctioned use of the service-role key (Phase 2A, ADR-024):
 * submitting a contact report through the capped `submit_contact_report`
 * RPC after Turnstile has passed. Callers get this one operation, never the
 * client itself, so the RLS-bypassing key cannot quietly gain new uses.
 *
 * Returns null when the service key is not configured, so the caller can
 * fall back to the public client until the secret + revoke migration land
 * (ordering documented in docs/DEPLOYMENT.md).
 */
export async function submitContactReportViaServiceRole(
  input: ContactReportInput,
): Promise<{ errorMessage: string } | { errorMessage: null } | null> {
  const supabase = createServiceClient();
  if (!supabase) return null;

  const { error } = await supabase.rpc("submit_contact_report", {
    p_category: input.category,
    p_surah_number: input.surahNumber,
    p_ayah_number: input.ayahNumber,
    p_edition: input.edition,
    p_message: input.message,
    p_reply_email: input.replyEmail,
    p_client_hash: input.clientHash,
  });
  return { errorMessage: error ? error.message : null };
}
