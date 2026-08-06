export type Plan = "free" | "pro";

const PLAN_KEY = "nomad-os:plan:v1";

export function readPlan(): Plan {
  if (typeof window === "undefined") return "free";
  return window.localStorage.getItem(PLAN_KEY) === "pro" ? "pro" : "free";
}

export function writePlan(plan: Plan) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PLAN_KEY, plan);
}
