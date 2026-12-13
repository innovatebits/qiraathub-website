"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type AuthSession =
  | { status: "loading" }
  | { status: "out" }
  | { status: "in"; userId: string; email: string | null };

/**
 * The signed-in state for DISPLAY ONLY (header menu, drawer links). It reads the browser session, which is not an
 * authorization signal: every account page and server action still verifies the user on the server. Reading it here
 * rather than in the header keeps public pages static.
 *
 * Sign-in and sign-out are server actions, so the page changes by soft navigation and the browser client never
 * sees an auth event. The session (a local cookie read, no network call) is therefore re-read on every route change.
 */
export function useAuthSession(): AuthSession {
  // Configuration is fixed at build time, so the server and the browser agree on this initial value.
  const [session, setSession] = useState<AuthSession>(() => ({ status: isSupabaseConfigured() ? "loading" : "out" }));
  const pathname = usePathname();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const client = createClient();
    let active = true;
    const apply = (user: { id: string; email?: string | null } | null | undefined) => {
      if (!active) return;
      setSession(user ? { status: "in", userId: user.id, email: user.email ?? null } : { status: "out" });
    };

    void client.auth
      .getSession()
      .then(({ data }) => apply(data.session?.user))
      .catch(() => apply(null));
    const { data } = client.auth.onAuthStateChange((_event, next) => apply(next?.user));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [pathname]);

  return session;
}
