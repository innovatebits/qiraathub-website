"use server";

import { ReadingActivitySchema } from "@qiraathub/shared";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isFeatureEnabled } from "@/lib/features/features";
import { requireUser } from "@/lib/supabase/require-user";

/**
 * Adds reading activity to the signed-in user's day. Called from the reader in the background, so it never
 * redirects or throws: a failure (signed out, flag off, offline, rate limit) simply returns `{ ok: false }`.
 */
export async function recordReadingAction(input: unknown): Promise<{ ok: boolean }> {
  if (!isFeatureEnabled("readingHistory") || !isSupabaseConfigured()) return { ok: false };
  const parsed = ReadingActivitySchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  try {
    const { client } = await requireUser();
    const { error } = await client.rpc("record_reading", {
      p_day: parsed.data.day,
      p_ayahs: parsed.data.ayahs,
      p_seconds: parsed.data.seconds,
    });
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}
