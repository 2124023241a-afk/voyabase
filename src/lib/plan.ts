import { safeGet, safeSet } from "./storage";

export type Plan = "free" | "pro";

const PLAN_KEY = "voyabase:plan:v1";
const LEGACY_PLAN_KEY = "nomad-os:plan:v1";

export function readPlan(): Plan {
  if (typeof window === "undefined") return "free";
  const current = safeGet(PLAN_KEY);
  if (current) return current === "pro" ? "pro" : "free";
  const legacy = safeGet(LEGACY_PLAN_KEY);
  if (legacy === "pro") {
    safeSet(PLAN_KEY, "pro");
    return "pro";
  }
  return "free";
}

export function writePlan(plan: Plan) {
  if (typeof window === "undefined") return;
  safeSet(PLAN_KEY, plan);
}