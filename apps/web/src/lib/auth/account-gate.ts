import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { hasEnabledAuthMethod } from "@/lib/features/features";

export type AccountGate =
  | { kind: "not-configured" }
  | { kind: "signed-out"; signInAvailable: boolean }
  | { kind: "ok"; user: { id: string; email: string | null } };

/** Who is asking, verified with Supabase on the server. Account pages render their content only for `ok`. */
export async function getAccountGate(): Promise<AccountGate> {
  if (!isSupabaseConfigured()) return { kind: "not-configured" };
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) return { kind: "signed-out", signInAvailable: hasEnabledAuthMethod() };
  return { kind: "ok", user: { id: data.user.id, email: data.user.email ?? null } };
}
