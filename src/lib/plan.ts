export type Plan = "free" | "pro";

const PLAN_KEY = "voyabase:plan:v1";
const LEGACY_PLAN_KEY = "nomad-os:plan:v1";

export function readPlan(): Plan {
  if (typeof window === "undefined") return "free";
  const current = window.localStorage.getItem(PLAN_KEY);
  if (current) return current === "pro" ? "pro" : "free";
  const legacy = window.localStorage.getItem(LEGACY_PLAN_KEY);
  if (legacy === "pro") {
    window.localStorage.setItem(PLAN_KEY, "pro");
    return "pro";
  }
  return "free";
}

export function writePlan(plan: Plan) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PLAN_KEY, plan);
}
