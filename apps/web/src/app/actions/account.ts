"use server";

import { isDeleteConfirmed } from "../../lib/auth/account-export";
import { isSupabaseConfigured } from "../../lib/supabase/env";
import { createClient } from "../../lib/supabase/server";
import { checkRateLimit } from "../../lib/platform/rate-limit";

export type DeleteAccountState = { status: "idle" | "deleted" | "error"; message?: string };

/**
 * Permanently deletes the signed-in user's account and all personal data. The database function only ever
 * deletes the caller's own record, identified by their session, never an id supplied by the client.
 */
export async function deleteAccountAction(_previous: DeleteAccountState, formData: FormData): Promise<DeleteAccountState> {
  if (!isSupabaseConfigured()) {
    return { status: "error", message: "Account deletion is not available right now." };
  }
  if (!isDeleteConfirmed(formData.get("confirmation"))) {
    return { status: "error", message: "Type DELETE exactly to confirm." };
  }

  const client = await createClient();
  const { data, error: authError } = await client.auth.getUser();
  if (authError || !data.user) return { status: "error", message: "Sign in again to delete your account." };

  if (!checkRateLimit("deletion", data.user.id).allowed) {
    return { status: "error", message: "Too many attempts right now. Please try again later." };
  }

  const { error } = await client.rpc("delete_my_account");
  if (error) return { status: "error", message: "We could not delete your account. Nothing was changed. Please try again." };

  // The session no longer maps to a user; clear its cookies. Failure here is harmless.
  await client.auth.signOut().catch(() => undefined);
  return { status: "deleted" };
}
