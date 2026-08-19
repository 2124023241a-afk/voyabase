"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createDataStore,
  type NomadState,
  type StoreWithSync,
} from "@/lib/data-store";
import { getUsdRates, type UsdRateTable } from "@/lib/finance";
import { messages } from "@/lib/i18n";
import { readPlan, writePlan, type Plan } from "@/lib/plan";
import { todayInTimezone } from "@/lib/stay-utils";
import { createSupabaseClient } from "@/lib/supabase";
import type { Language } from "@/lib/types";

export function useNomadData() {
  const [store] = useState<StoreWithSync>(() => createDataStore());
  const supabase = useState(() => createSupabaseClient())[0];
  const [syncStatus, setSyncStatus] = useState<
    "local" | "syncing" | "synced" | "offline"
  >("local");
  const [state, setState] = useState<NomadState | null>(null);
  const [usdRates, setUsdRates] = useState<UsdRateTable | null>(null);
  const [plan, setPlan] = useState<Plan>(() => readPlan());
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [dayKey, setDayKey] = useState("");

  useEffect(() => {
    if (!state) return;
    const timezone = state.settings.displayTimezone;
    const id = window.setInterval(() => {
      const next = todayInTimezone(timezone, new Date());
      setDayKey((current) => (current === next ? current : next));
    }, 30_000);
    return () => window.clearInterval(id);
  }, [state]);

  const reload = useCallback(async () => {
    const next = await store.getState();
    setState(next);
  }, [store]);

  useEffect(() => {
    let cancelled = false;
    void store.getState().then((next) => {
      if (!cancelled) {
        setState(next);
        setPlan(readPlan());
      }
    });
    const unsubscribe = store.subscribe(reload);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [store, reload]);

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      setAccessToken(data.session?.access_token ?? null);
      if (data.session) {
        setSyncStatus("syncing");
        void (async () => {
          const ok = store.syncRemote ? await store.syncRemote() : true;
          setSyncStatus(ok ? "synced" : "offline");
        })();
      } else {
        setSyncStatus("local");
      }
    });
    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setAccessToken(session?.access_token ?? null);
        if (session) {
          setSyncStatus("syncing");
          const ok = store.syncRemote ? await store.syncRemote() : true;
          setSyncStatus(ok ? "synced" : "offline");
          const response = await fetch("/api/plan", {
            headers: {
              Authorization: `Bearer ${session.access_token}`,
            },
          });
          const data = (await response.json().catch(() => ({}))) as {
            source?: string;
            plan?: "free" | "pro";
          };

          if (data.source === "server") {
            if (data.plan === "pro") {
              writePlan("pro");
              setPlan("pro");
            } else {
              writePlan("free");
              setPlan("free");
            }
            return;
          }

          const { data: profile } = await supabase
            .from("profiles")
            .select("plan")
            .eq("id", session.user.id)
            .maybeSingle();
          if (profile?.plan === "pro") {
            writePlan("pro");
            setPlan("pro");
          }
        } else {
          setSyncStatus("local");
        }
      },
    );
    return () => subscription.subscription.unsubscribe();
  }, [store, supabase]);

  useEffect(() => {
    let cancelled = false;
    void getUsdRates().then((rates) => {
      if (!cancelled) setUsdRates(rates);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const language: Language = state?.settings.language ?? "zh";
  const ui = messages(language);
  const today = state
    ? dayKey || todayInTimezone(state.settings.displayTimezone, new Date())
    : "";

  const selectLanguage = useCallback(
    async (next: Language) => {
      if (!state || next === language) return;
      await store.saveSettings({ ...state.settings, language: next });
      await reload();
    },
    [language, reload, state, store],
  );

  const upgrade = useCallback(() => {
    writePlan("pro");
    setPlan("pro");
  }, []);

  return {
    store,
    state,
    reload,
    usdRates,
    plan,
    upgrade,
    syncStatus,
    accessToken,
    language,
    ui,
    today,
    selectLanguage,
  };
}
