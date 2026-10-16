/** Local teaching protocol. Never a grading receipt or a remote execution contract. */
export const VERSION = "dsa-visualizer-trace-v1" as const;
export const LIMITS = Object.freeze({
  source: 100000,
  input: 65536,
  nodes: 12000,
  depth: 80,
  instructions: 100000,
  calls: 128,
  slots: 20000,
  string: 16000,
  events: 20000,
  bytes: 4 * 1024 * 1024,
  deadline: 2000,
});
export type Value =
  null | boolean | number | string | { ref: number } | { special: string };
export type Location = { line: number; column: number };
export type Heap = {
  kind: "array" | "object";
  entries: Record<string, Value>;
  length?: number;
};
export type Frame = { id: number; name: string; locals: Record<string, Value> };
export type State = {
  frames: Frame[];
  heap: Record<string, Heap>;
  output: string[];
};
export type Delta =
  | { op: "frame"; frame: Frame }
  | { op: "pop"; id: number }
  | { op: "local"; frame: number; name: string; value: Value }
  | { op: "delete"; frame: number; name: string }
  | { op: "heap"; id: number; value: Heap }
  | { op: "write"; id: number; key: string; value?: Value; length?: number }
  | { op: "output"; value: string };
export type EventKind =
  | "line"
  | "assign"
  | "read"
  | "write"
  | "compare"
  | "call"
  | "return"
  | "exception";
export type TraceEvent = {
  runId: string;
  seq: number;
  location: Location;
  kind: EventKind;
  frame: number;
  detail: string;
  deltas: Delta[];
  object?: number;
  key?: string;
  accesses?: { object: number; key: string }[];
};
export type Request = {
  runId: string;
  revision: string;
  language: string;
  entry: string;
  inputId: string;
  source: string;
  input: unknown;
};
export type Outcome =
  | "ready"
  | "syntax error"
  | "runtime error"
  | "execution limit reached"
  | "unsupported";
export type Estimate = {
  time: "O(1)" | "O(n)" | null;
  space: "O(1)" | null;
  reason: string;
  lines: number[];
  variables: string[];
  case: "worst-case upper bound";
};
export type Trace = {
  version: typeof VERSION;
  request: Omit<Request, "source" | "input">;
  outcome: Outcome;
  message: string;
  partial: boolean;
  events: TraceEvent[];
  checkpoints: { at: number; state: State }[];
  result?: Value;
  metrics: {
    instructions: number;
    comparisons: number;
    writes: number;
    maxDepth: number;
    peakSlots: number;
    peakCollectionSize: number;
    inputSize: number;
  };
  estimate: Estimate;
};
export const emptyState = (): State => ({ frames: [], heap: {}, output: [] });
export const unknownEstimate = (reason: string): Estimate => ({
  time: null,
  space: null,
  reason,
  lines: [],
  variables: [],
  case: "worst-case upper bound",
});
export function display(value: Value | undefined): string {
  if (value === undefined) return "undefined";
  if (value !== null && typeof value === "object")
    return "ref" in value ? `#${value.ref}` : value.special;
  return typeof value === "string" ? JSON.stringify(value) : String(value);
}
export class TraceFault extends Error {
  constructor(
    public outcome: Outcome,
    message: string,
    public location?: Location,
  ) {
    super(message);
  }
}
export function metadata(r: Request): Trace["request"] {
  return {
    runId: r.runId,
    revision: r.revision,
    language: r.language,
    entry: r.entry,
    inputId: r.inputId,
  };
}
export function failedTrace(
  r: Request,
  outcome: Outcome,
  message: string,
): Trace {
  return {
    version: VERSION,
    request: metadata(r),
    outcome,
    message,
    partial: false,
    events: [],
    checkpoints: [],
    metrics: {
      instructions: 0,
      comparisons: 0,
      writes: 0,
      maxDepth: 0,
      peakSlots: 0,
      peakCollectionSize: 0,
      inputSize: 0,
    },
    estimate: unknownEstimate("No supported analysis available."),
  };
}
