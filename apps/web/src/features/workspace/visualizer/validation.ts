import { apply } from "./replay";
import { z } from "zod";
import {
  LIMITS,
  VERSION,
  emptyState,
  type Value,
  type Request,
  type Trace,
} from "./trace";
const integer = z.number().int().nonnegative();
const value = z.union([
  z.null(),
  z.boolean(),
  z.number().finite(),
  z.string().max(LIMITS.string),
  z.object({ ref: integer }).strict(),
  z.object({ special: z.string().max(200) }).strict(),
]);
const heap = z
  .object({
    kind: z.enum(["array", "object"]),
    entries: z.record(z.string().max(200), value),
    length: integer.max(LIMITS.slots).optional(),
  })
  .strict();
const frame = z
  .object({
    id: integer,
    name: z.string().max(200),
    locals: z.record(z.string().max(220), value),
  })
  .strict();
const state = z
  .object({
    frames: z.array(frame).max(LIMITS.calls + 1),
    heap: z.record(z.string(), heap),
    output: z.array(z.string().max(LIMITS.string)).max(100),
  })
  .strict();
const delta = z.discriminatedUnion("op", [
  z.object({ op: z.literal("frame"), frame }).strict(),
  z.object({ op: z.literal("pop"), id: integer }).strict(),
  z
    .object({
      op: z.literal("local"),
      frame: integer,
      name: z.string().max(220),
      value,
    })
    .strict(),
  z
    .object({
      op: z.literal("delete"),
      frame: integer,
      name: z.string().max(220),
    })
    .strict(),
  z.object({ op: z.literal("heap"), id: integer, value: heap }).strict(),
  z
    .object({
      op: z.literal("write"),
      id: integer,
      key: z.string().max(200),
      value: value.optional(),
      length: integer.max(LIMITS.slots).optional(),
    })
    .strict(),
  z
    .object({ op: z.literal("output"), value: z.string().max(LIMITS.string) })
    .strict(),
]);
const schema = z
  .object({
    version: z.literal(VERSION),
    request: z
      .object({
        runId: z.string().max(100),
        revision: z.string().max(LIMITS.source + 1000),
        language: z.string().max(30),
        entry: z.string().max(200),
        inputId: z.string().max(LIMITS.input + 1000),
      })
      .strict(),
    outcome: z.enum([
      "ready",
      "syntax error",
      "runtime error",
      "execution limit reached",
      "unsupported",
    ]),
    message: z.string().max(500),
    partial: z.boolean(),
    result: value.optional(),
    events: z
      .array(
        z
          .object({
            runId: z.string().max(100),
            seq: integer,
            location: z
              .object({ line: integer.min(1), column: integer })
              .strict(),
            kind: z.enum([
              "line",
              "assign",
              "read",
              "write",
              "compare",
              "call",
              "return",
              "exception",
            ]),
            frame: integer,
            detail: z.string().max(500),
            deltas: z.array(delta).max(LIMITS.slots * 2),
            object: integer.optional(),
            key: z.string().max(200).optional(),
            accesses: z
              .array(
                z
                  .object({ object: integer, key: z.string().max(200) })
                  .strict(),
              )
              .max(2)
              .optional(),
          })
          .strict(),
      )
      .max(LIMITS.events),
    checkpoints: z.array(z.object({ at: integer, state }).strict()).max(201),
    metrics: z
      .object({
        instructions: integer.max(LIMITS.instructions + 1),
        comparisons: integer,
        writes: integer,
        maxDepth: integer.max(LIMITS.calls),
        peakSlots: integer.max(LIMITS.slots),
        peakCollectionSize: integer.max(LIMITS.slots),
        inputSize: integer.max(LIMITS.slots),
      })
      .strict(),
    estimate: z
      .object({
        time: z.enum(["O(1)", "O(n)"]).nullable(),
        space: z.literal("O(1)").nullable(),
        reason: z.string().max(1000),
        lines: z.array(integer),
        variables: z.array(z.string().max(300)),
        case: z.literal("worst-case upper bound"),
      })
      .strict(),
  })
  .strict();
export function validateTrace(raw: unknown, request: Request): Trace {
  if (JSON.stringify(raw).length * 2 > LIMITS.bytes + 300000)
    throw Error("TRACE_SIZE");
  const trace = schema.parse(raw);
  for (const k of [
    "runId",
    "revision",
    "language",
    "entry",
    "inputId",
  ] as const)
    if (trace.request[k] !== request[k]) throw Error("TRACE_IDENTITY");
  const sourceLines = request.source.split(/\r\n|[\n\r\u2028\u2029]/);
  if (
    trace.events.some(
      (e, i) =>
        e.seq !== i ||
        e.runId !== request.runId ||
        e.location.line > sourceLines.length ||
        e.location.column > (sourceLines[e.location.line - 1]?.length ?? 0),
    )
  )
    throw Error("TRACE_SEQUENCE");
  if (
    trace.checkpoints.some(
      (c, i) => c.at !== i * 100 || c.at >= trace.events.length,
    )
  )
    throw Error("TRACE_CHECKPOINT");
  const reconstructed = emptyState();
  const knownFrames = new Set<number>();
  const safe = (key: string) => {
    if (["__proto__", "prototype", "constructor"].includes(key))
      throw Error("TRACE_PROPERTY");
  };
  const ref = (v: Value | undefined) => {
    if (v && typeof v === "object" && "ref" in v && !reconstructed.heap[v.ref])
      throw Error("TRACE_REFERENCE");
  };
  for (const event of trace.events) {
    for (const change of event.deltas) {
      if (change.op === "frame") {
        if (knownFrames.has(change.frame.id)) throw Error("TRACE_FRAME");
        knownFrames.add(change.frame.id);
        for (const [k, v] of Object.entries(change.frame.locals)) {
          safe(k);
          ref(v);
        }
      }
      if (change.op === "pop" && reconstructed.frames.at(-1)?.id !== change.id)
        throw Error("TRACE_STACK");
      if (change.op === "local" || change.op === "delete") {
        safe(change.name);
        if (!reconstructed.frames.some((f) => f.id === change.frame))
          throw Error("TRACE_SCOPE");
        if (change.op === "local") ref(change.value);
      }
      if (change.op === "heap") {
        if (reconstructed.heap[change.id]) throw Error("TRACE_HEAP");
        for (const [k, v] of Object.entries(change.value.entries)) {
          safe(k);
          ref(v);
        }
      }
      if (change.op === "write") {
        safe(change.key);
        if (!reconstructed.heap[change.id]) throw Error("TRACE_HEAP");
        ref(change.value);
      }
      apply(reconstructed, [change]);
    }
    if (!knownFrames.has(event.frame)) throw Error("TRACE_FRAME");
    const checkpoint = trace.checkpoints[event.seq / 100];
    if (
      checkpoint &&
      JSON.stringify(checkpoint.state) !== JSON.stringify(reconstructed)
    )
      throw Error("TRACE_CHECKPOINT_STATE");
  }
  ref(trace.result);
  return trace;
}
