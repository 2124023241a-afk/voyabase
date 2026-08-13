"use client";

import { useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";

import { track } from "@/lib/analytics";
import { createSupabaseClient } from "@/lib/supabase";

export function useSupabaseAuth() {
  const client = useMemo(() => createSupabaseClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!client);

  useEffect(() => {
    if (!client) return;
    void client.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setReady(true);
    });
    const { data: subscription } = client.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setReady(true);
      },
    );
    return () => subscription.subscription.unsubscribe();
  }, [client]);

  async function signInWithEmail(email: string): Promise<
    | { ok: true; code: "OK" }
    | {
        ok: false;
        code: "NOT_CONFIGURED" | "RATE_LIMITED" | "SIGN_IN_FAILED";
        message?: string;
      }
  > {
    if (!client) return { ok: false, code: "NOT_CONFIGURED" };
    const { error } = await client.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: window.location.origin },
    });
    if (!error) {
      track("signup_magic_link_sent", { email });
      return { ok: true, code: "OK" };
    }
    const message = error.message || "";
    if (/rate limit/i.test(message)) {
      return { ok: false, code: "RATE_LIMITED", message };
    }
    return { ok: false, code: "SIGN_IN_FAILED", message };
  }

  async function signOut() {
    await client?.auth.signOut();
  }

  return { client, user, ready, signInWithEmail, signOut };
}
