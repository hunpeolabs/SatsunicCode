import { matchesUnorderedJsonSet } from "./json-result-set";
import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { executionBindingSchema } from "../../../packages/contracts/src/execution";
import {
  JSON_COMPARISON_POLICIES,
  JSON_COMPARISON_REVISION,
  validAlternativeJsonOutput,
  type JsonComparisonPolicy,
} from "../../../packages/domain/src/execution-comparison";
import {
  sameBinding,
  type ExecutionJob,
  type TrustedEvaluation,
} from "../../../packages/domain/src/execution-job";

const MAX_BYTES = 65536,
  MAX_NODES = 12000,
  MAX_DEPTH = 32;
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");

/** Deterministic JSON only. Never executes learner code or coerces arbitrary objects. */
function boundedCanonicalJson(
  raw: unknown,
  maxBytes: number,
  maxNodes: number,
): string {
  let nodes = 0,
    bytes = 0;
  const seen = new Set<object>(),
    chunks: string[] = [];
  const append = (piece: string) => {
    bytes += Buffer.byteLength(piece, "utf8");
    if (bytes > maxBytes) throw Error("JSON_LIMIT");
    chunks.push(piece);
  };
  const quote = (value: string) => {
    if (value.length > maxBytes) throw Error("JSON_LIMIT");
    append(JSON.stringify(value));
  };
  const visit = (value: unknown, depth: number): void => {
    if (++nodes > maxNodes || depth > MAX_DEPTH) throw Error("JSON_LIMIT");
    if (typeof value === "string") {
      quote(value);
      return;
    }
    if (value === null || typeof value === "boolean") {
      append(JSON.stringify(value));
      return;
    }
    if (typeof value === "number") {
      if (
        !Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value))
      )
        throw Error("JSON_NUMBER");
      append(JSON.stringify(value));
      return;
    }
    if (typeof value !== "object" || seen.has(value)) throw Error("JSON_VALUE");
    const array = Array.isArray(value),
      prototype = Object.getPrototypeOf(value);
    if (!array && prototype !== Object.prototype && prototype !== null)
      throw Error("JSON_VALUE");
    seen.add(value);
    const descriptors = Object.getOwnPropertyDescriptors(value),
      keys = Object.keys(value);
    for (const key of Reflect.ownKeys(value)) {
      if (typeof key !== "string") throw Error("JSON_VALUE");
      if (array && key === "length") continue;
      if (
        !descriptors[key]?.enumerable ||
        !Object.hasOwn(descriptors[key]!, "value")
      )
        throw Error("JSON_VALUE");
    }
    if (
      array &&
      (keys.length !== value.length || keys.some((key, i) => key !== String(i)))
    )
      throw Error("JSON_ARRAY");
    if (!array) keys.sort();
    append(array ? "[" : "{");
    keys.forEach((key, i) => {
      if (i) append(",");
      if (!array) {
        quote(key);
        append(":");
      }
      visit(descriptors[key]!.value, depth + 1);
    });
    append(array ? "]" : "}");
    seen.delete(value);
  };
  visit(raw, 0);
  return chunks.join("");
}

export function canonicalJson(raw: unknown): string {
  return boundedCanonicalJson(raw, MAX_BYTES, MAX_NODES);
}

/** Server-owned fixture input can be larger than candidate output; still bounded. */
export function canonicalInputJson(raw: unknown): string {
  return boundedCanonicalJson(raw, 262144, 131072);
}

export function matchesJsonFixture(
  policy: JsonComparisonPolicy,
  input: unknown,
  expected: unknown,
  actual: unknown,
): boolean {
  try {
    const canonical = canonicalJson(actual);
    if (policy === "json-result-set-v1" || policy === "word-search-set-v1")
      return matchesUnorderedJsonSet(policy, expected, actual, canonicalJson);
    return policy === "exact-json-v1"
      ? canonical === canonicalJson(expected)
      : validAlternativeJsonOutput(policy, input, actual, expected);
  } catch {
    return false;
  }
}

// Compare decimal lexemes before Number conversion can silently underflow or round.
function normalizedDecimal(token: string): string {
  const match = /^(-?)([0-9]+)(?:\.([0-9]+))?(?:[eE]([+-]?[0-9]+))?$/.exec(
    token,
  );
  if (!match) throw Error("JSON_NUMBER");
  const fraction = match[3] ?? "";
  let digits = (match[2]! + fraction).replace(/^0+/, "");
  if (!digits) return "0";
  const exponentToken = match[4] ?? "0",
    exponentDigits = exponentToken.replace(/^[+-]?0*/, "");
  // At most65K significant input characters cannot offset an exponent of this size.
  if (exponentDigits.length > 6) throw Error("JSON_NUMBER");
  let exponent = Number(exponentToken) - fraction.length;
  const trimmed = digits.replace(/0+$/, "");
  exponent += digits.length - trimmed.length;
  digits = trimmed;
  return match[1] + digits + "e" + exponent;
}

/** Single bounded UTF-8 JSON value. Duplicate keys and trailing/debug text are rejected. */
export function parseCandidateJson(bytes: Uint8Array): unknown {
  if (bytes.byteLength > MAX_BYTES) throw Error("JSON_LIMIT");
  const source = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(bytes);
  let at = 0,
    nodes = 0;
  const whitespace = () => {
    while (at < source.length && /[ \t\r\n]/.test(source[at]!)) at++;
  };
  const string = (): string => {
    const start = at++;
    while (at < source.length) {
      const c = source[at++]!;
      if (c === '"') return JSON.parse(source.slice(start, at)) as string;
      if (c === "\\") at++;
    }
    throw Error("JSON_SYNTAX");
  };
  const value = (depth: number): unknown => {
    whitespace();
    if (++nodes > MAX_NODES || depth > MAX_DEPTH) throw Error("JSON_LIMIT");
    const c = source[at];
    if (c === '"') return string();
    if (c === "[" || c === "{") {
      const array = c === "[",
        end = array ? "]" : "}";
      at++;
      whitespace();
      const out: unknown[] = [],
        object: Record<string, unknown> = Object.create(null),
        keys = new Set<string>();
      if (source[at] === end) {
        at++;
        return array ? out : object;
      }
      while (at < source.length) {
        if (array) out.push(value(depth + 1));
        else {
          whitespace();
          if (source[at] !== '"') throw Error("JSON_SYNTAX");
          const key = string();
          if (keys.has(key)) throw Error("JSON_DUPLICATE_KEY");
          keys.add(key);
          whitespace();
          if (source[at++] !== ":") throw Error("JSON_SYNTAX");
          object[key] = value(depth + 1);
        }
        whitespace();
        if (source[at] === end) {
          at++;
          return array ? out : object;
        }
        if (source[at++] !== ",") throw Error("JSON_SYNTAX");
      }
      throw Error("JSON_SYNTAX");
    }
    for (const [literal, result] of [
      ["true", true],
      ["false", false],
      ["null", null],
    ] as const)
      if (source.startsWith(literal, at)) {
        at += literal.length;
        return result;
      }
    const number = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/.exec(
      source.slice(at),
    );
    if (!number) throw Error("JSON_SYNTAX");
    at += number[0].length;
    const result = Number(number[0]);
    if (
      !Number.isFinite(result) ||
      (Number.isInteger(result) && !Number.isSafeInteger(result)) ||
      normalizedDecimal(number[0]) !== normalizedDecimal(JSON.stringify(result))
    )
      throw Error("JSON_NUMBER");
    return result;
  };
  const result = value(0);
  whitespace();
  if (at !== source.length) throw Error("JSON_TRAILING");
  canonicalJson(result);
  return result;
}

const bankSchema = z
  .object({
    format: z.literal("dsa-json-bank-v1"),
    problemRevision: executionBindingSchema.shape.problemRevision,
    comparison: z.enum(JSON_COMPARISON_POLICIES).default("exact-json-v1"),
    comparisonRevision: z
      .literal(JSON_COMPARISON_REVISION)
      .default(JSON_COMPARISON_REVISION),
    cases: z
      .array(
        z
          .object({
            caseId: z.string().regex(/^case-[0-9]{4}$/),
            input: z.unknown(),
            expected: z.unknown(),
          })
          .strict(),
      )
      .min(1)
      .max(256),
  })
  .strict();
export type JsonFixtureBank = z.input<typeof bankSchema>;
type NormalizedJsonFixtureBank = z.output<typeof bankSchema>;

/** Trusted server projection; no expected values or grader authority enter sandbox stdin. */
export function runnerInputProjection(raw: unknown) {
  const bank = snapshotBank(raw);
  const suiteDigest = fixtureBankDigest(bank);
  return { suiteDigest, problemRevision: bank.problemRevision,
    comparison: bank.comparison, comparisonRevision: bank.comparisonRevision,
    schedule: bank.cases.map(c => c.caseId), inputs: bank.cases.map(c => c.input) };
}

function snapshotBank(raw: unknown): NormalizedJsonFixtureBank {
  const bank = bankSchema.parse(raw);
  let totalBytes = 0,
    expectedBytes = 0;
  return {
    ...bank,
    cases: bank.cases.map((c) => {
      const input = canonicalInputJson(c.input),
        expected = canonicalJson(c.expected);
      expectedBytes += Buffer.byteLength(expected);
      totalBytes += Buffer.byteLength(input) + Buffer.byteLength(expected);
      if (totalBytes > 2 * 1024 * 1024 || expectedBytes > MAX_BYTES)
        throw Error("BANK_LIMIT");
      return {
        caseId: c.caseId,
        input: JSON.parse(input),
        expected: JSON.parse(expected),
      };
    }),
  };
}

/** Hash includes case order, exact input and expected result. No expected value enters sandbox IO. */
export function fixtureBankDigest(raw: unknown): string {
  const bank = snapshotBank(raw);
  const ids = new Set<string>();
  let bytes = 0;
  const cases = bank.cases.map((c) => {
    if (ids.has(c.caseId)) throw Error("DUPLICATE_CASE");
    ids.add(c.caseId);
    const input = canonicalInputJson(c.input),
      expected = canonicalJson(c.expected);
    bytes += Buffer.byteLength(input) + Buffer.byteLength(expected);
    return [c.caseId, digest(input), digest(expected)];
  });
  if (bytes > 2 * 1024 * 1024) throw Error("BANK_LIMIT");
  return digest(
    JSON.stringify([
      bank.format,
      bank.problemRevision,
      bank.comparison,
      bank.comparisonRevision,
      cases,
    ]),
  );
}

const receiptSchema = z
  .object({
    dispatchId: z.string().regex(/^[a-f0-9]{64}$/),
    providerReceiptId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
    imageId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
    binding: executionBindingSchema,
    state: z.literal("COMPLETED"),
  })
  .strict();
export type CompletedCaseOutput = {
  caseId: string;
  stdout: Uint8Array;
  exitCode: number;
};
export type JsonGradeResult =
  | { kind: "GRADED"; evaluation: TrustedEvaluation }
  | {
      kind: "REJECTED";
      category:
        | "UNQUALIFIED"
        | "INVALID_SUITE"
        | "STALE_BINDING"
        | "INCOMPLETE_RECEIPT";
    };

/** Internal comparator. Authority and receipt come from trusted orchestration, never request/stdout. */
export function gradeCompletedJson(
  job: ExecutionJob,
  dispatchId: string,
  authority: {
    qualifiedSuiteDigests: readonly string[];
    qualifiedRuntimeImages: Readonly<Record<string, string>>;
  },
  rawBank: unknown,
  rawReceipt: unknown,
  outputs: readonly CompletedCaseOutput[],
): JsonGradeResult {
  if (
    !/^[a-zA-Z0-9_-]{1,128}$/.test(job.ownerUid) ||
    !z.string().uuid().safeParse(job.requestId).success ||
    !executionBindingSchema.safeParse(job.binding).success ||
    !["DISPATCHING", "UNKNOWN", "QUEUED", "RUNNING", "EVALUATED"].includes(
      job.state,
    )
  )
    return { kind: "REJECTED", category: "INCOMPLETE_RECEIPT" };
  // Same owner/request digest contract as budgetDispatchId; caller cannot choose another job's receipt.
  if (dispatchId !== digest(JSON.stringify([job.ownerUid, job.requestId])))
    return { kind: "REJECTED", category: "STALE_BINDING" };
  let bank: NormalizedJsonFixtureBank, suiteDigest: string;
  try {
    bank = snapshotBank(rawBank);
    suiteDigest = fixtureBankDigest(bank);
  } catch {
    return { kind: "REJECTED", category: "INVALID_SUITE" };
  }
  if (
    !authority.qualifiedSuiteDigests.includes(suiteDigest) ||
    !Object.hasOwn(
      authority.qualifiedRuntimeImages,
      job.binding.runtimeRevision,
    )
  )
    return { kind: "REJECTED", category: "UNQUALIFIED" };
  if (
    job.binding.testRevision !== "sha256-" + suiteDigest ||
    job.binding.problemRevision !== bank.problemRevision
  )
    return { kind: "REJECTED", category: "STALE_BINDING" };
  const parsed = receiptSchema.safeParse(rawReceipt);
  if (!parsed.success)
    return { kind: "REJECTED", category: "INCOMPLETE_RECEIPT" };
  const receipt = parsed.data;
  if (
    receipt.dispatchId !== dispatchId ||
    !sameBinding(receipt.binding, job.binding) ||
    receipt.imageId !==
      authority.qualifiedRuntimeImages[job.binding.runtimeRevision]
  )
    return { kind: "REJECTED", category: "STALE_BINDING" };
  if (
    outputs.length !== bank.cases.length ||
    new Set(outputs.map((o) => o.caseId)).size !== outputs.length ||
    outputs.some(
      (o) =>
        !bank.cases.some((c) => c.caseId === o.caseId) ||
        !Number.isSafeInteger(o.exitCode) ||
        o.exitCode < 0 ||
        o.exitCode > 255 ||
        !(o.stdout instanceof Uint8Array),
    )
  )
    return { kind: "REJECTED", category: "INCOMPLETE_RECEIPT" };
  let verdict: TrustedEvaluation["verdict"] =
    outputs.reduce((total, o) => total + o.stdout.byteLength, 0) > MAX_BYTES
      ? "RUNTIME_ERROR"
      : "ACCEPTED";
  // Evaluate every complete case; deterministic precedence independent of provider result order.
  for (const c of bank.cases) {
    const output = outputs.find((o) => o.caseId === c.caseId)!;
    if (output.exitCode !== 0) {
      verdict = "RUNTIME_ERROR";
      continue;
    }
    try {
      const actual = parseCandidateJson(output.stdout);
      if (
        !matchesJsonFixture(bank.comparison, c.input, c.expected, actual) &&
        verdict !== "RUNTIME_ERROR"
      )
        verdict = "WRONG_ANSWER";
    } catch {
      verdict = "RUNTIME_ERROR";
    }
  }
  return {
    kind: "GRADED",
    evaluation: {
      ownerUid: job.ownerUid,
      requestId: job.requestId,
      binding: { ...job.binding },
      verdict,
    },
  };
}
