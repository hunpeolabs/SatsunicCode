import type { GrowthFeature } from "../../../../packages/contracts/src/growth";
export type MeasuredAction =
  | "page"
  | "open"
  | "run_intent"
  | "submit_intent"
  | "bookmark_saved"
  | "progress_saved";
export function featureFromPath(path: string): GrowthFeature {
  if (/^\/(?:practice|roadmaps\/dsa)(?:\/|$)/.test(path)) return "dsa";
  if (path.includes("ai-engineer") || path.includes("ai-builder"))
    return "ai-builder";
  return path.includes("project")
    ? "projects"
    : path.includes("ai-builder")
      ? "ai-builder"
      : path.includes("interview")
        ? "interviews"
        : path.includes("roadmap") || path.includes("learn")
          ? "roadmaps"
          : "dsa";
}
const listeners = new Set<
  (kind: MeasuredAction, feature?: GrowthFeature) => void
>();
export function measureAction(action: string, feature?: GrowthFeature) {
  const kind = action === "practice_open" ? "open" : action;
  if (
    [
      "open",
      "run_intent",
      "submit_intent",
      "bookmark_saved",
      "progress_saved",
    ].includes(kind)
  )
    listeners.forEach((fn) => fn(kind as MeasuredAction, feature));
}
export function onMeasuredAction(
  fn: (kind: MeasuredAction, feature?: GrowthFeature) => void,
) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
