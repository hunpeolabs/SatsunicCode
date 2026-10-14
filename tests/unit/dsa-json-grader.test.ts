import { describe, expect, it } from "vitest";
import { authoredProblems } from "../../content/original/dsa/authored";
import { authoredKits } from "../../content/private/dsa/authored";
import { buildAuthorFixtureBank } from "../../content/private/dsa/fixture-bank";
import {
  canonicalJson,
  canonicalInputJson,
  fixtureBankDigest,
  gradeCompletedJson,
  matchesJsonFixture,
  parseCandidateJson,
  type CompletedCaseOutput,
  type JsonFixtureBank,
} from "../../functions/src/execution/json-grader";
import { budgetDispatchId } from "../../functions/src/execution/budget";
import { executionIdentity } from "../../functions/src/execution/ledger";
import type { ExecutionJob } from "../../packages/domain/src/execution-job";
import {
  validAlternativeJsonOutput,
  JSON_COMPARISON_REVISION,
  type JsonComparisonPolicy,
} from "../../packages/domain/src/execution-comparison";
const bytes = (s: string) => new TextEncoder().encode(s);
const bank: JsonFixtureBank = {
  format: "dsa-json-bank-v1",
  problemRevision: "duplicate-check-v1",
  cases: [
    {
      caseId: "case-0000",
      input: { privateInput: "owner-fixture-only" },
      expected: { a: 1, b: [true, null] },
    },
    { caseId: "case-0001", input: [], expected: 0 },
  ],
};
const suite = fixtureBankDigest(bank),
  runtime = "python-synthetic-v1";
const job: ExecutionJob = {
  ...executionIdentity(
    "syntheticOwner",
    {
      requestId: "96b31db6-a596-4f25-91fd-963e654c1200",
      problemRevision: "duplicate-check-v1",
      mode: "submit",
      language: "python",
      source: "def solve(data): return 0",
    },
    {
      problemRevision: "duplicate-check-v1",
      testRevision: "sha256-" + suite,
      runtimeRevision: runtime,
      language: "python",
    },
    1791864000000,
  ),
  state: "RUNNING",
};
const dispatch = budgetDispatchId(job),
  authority = {
    qualifiedSuiteDigests: [suite],
    qualifiedRuntimeImages: { [runtime]: "im-synthetic-only" },
  };
const receipt = {
  dispatchId: dispatch,
  providerReceiptId: "sb-synthetic-only",
  imageId: "im-synthetic-only",
  binding: { ...job.binding },
  state: "COMPLETED",
};
const outputs: CompletedCaseOutput[] = bank.cases.map((c) => ({
  caseId: c.caseId,
  stdout: bytes(JSON.stringify(c.expected)),
  exitCode: 0,
}));

describe("Dormant trusted JSON grading: synthetic receipts only, no learner execution", () => {
  it("accepts every valid alternative answer while preserving permutation,multiplicity and peak conditions", () => {
    const examples: {
      policy: JsonComparisonPolicy;
      input: unknown;
      expected: unknown;
      valid: unknown[];
      invalid: unknown[];
    }[] = [
      {
        policy: "wiggle-permutation-v1",
        input: { values: [1, 2, 3, 4] },
        expected: [1, 3, 2, 4],
        valid: [
          [2, 4, 1, 3],
          [1, 4, 2, 3],
        ],
        invalid: [[1, 2, 3, 4], [1, 4, 1, 3], [1, 3, 2], { accepted: true }],
      },
      {
        policy: "non-average-permutation-v1",
        input: { values: [1, 2, 3, 4] },
        expected: [1, 3, 2, 4],
        valid: [
          [4, 2, 3, 1],
          [2, 4, 1, 3],
        ],
        invalid: [[1, 2, 3, 4], [1, 3, 2, 2], null],
      },
      {
        policy: "peak-index-v1",
        input: { values: [1, 3, 2, 4, 1] },
        expected: 1,
        valid: [1, 3],
        invalid: [0, 2, 4, -1, 5, 1.5, [1]],
      },
      {
        policy: "peak-index-v1",
        input: { values: Array.from({ length: 1024 }, (_, i) => i % 2) },
        expected: 1,
        valid: [1, 511, 1023],
        invalid: [0, 512, 1024],
      },
    ];
    for (const e of examples) {
      const alternativeBank: JsonFixtureBank = {
        ...bank,
        comparison: e.policy,
        comparisonRevision: JSON_COMPARISON_REVISION,
        cases: [{ caseId: "case-0000", input: e.input, expected: e.expected }],
      };
      const hash = fixtureBankDigest(alternativeBank),
        boundJob = {
          ...job,
          binding: { ...job.binding, testRevision: "sha256-" + hash },
        },
        boundReceipt = { ...receipt, binding: boundJob.binding },
        qualified = { ...authority, qualifiedSuiteDigests: [hash] };
      for (const actual of e.valid.concat(e.invalid)) {
        const result = gradeCompletedJson(
          boundJob,
          dispatch,
          qualified,
          alternativeBank,
          boundReceipt,
          [
            {
              caseId: "case-0000",
              stdout: bytes(JSON.stringify(actual)),
              exitCode: 0,
            },
          ],
        );
        expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
          e.valid.includes(actual) ? "ACCEPTED" : "WRONG_ANSWER",
        );
      }
      expect(
        gradeCompletedJson(
          boundJob,
          dispatch,
          qualified,
          { ...alternativeBank, comparison: "exact-json-v1" },
          boundReceipt,
          outputs,
        ),
      ).toEqual({ kind: "REJECTED", category: "UNQUALIFIED" });
      expect(
        gradeCompletedJson(
          boundJob,
          dispatch,
          qualified,
          { ...alternativeBank, comparisonRevision: "unreviewed-v2" },
          boundReceipt,
          outputs,
        ),
      ).toEqual({ kind: "REJECTED", category: "INVALID_SUITE" });
    }
  });
  it("validates every candidate permutation of small arrays including duplicate values", () => {
    const permutations = (values: number[]): number[][] =>
      values.length
        ? values.flatMap((v, i) =>
            permutations(values.filter((_, j) => j !== i)).map((rest) => [
              v,
              ...rest,
            ]),
          )
        : [[]];
    for (const values of [[], [1], [1, 2], [1, 2, 3, 4, 5], [0, 0, 1, 2]])
      for (const output of permutations(values)) {
        const wiggle = output.every(
          (v, i) =>
            i === 0 || (i % 2 ? v >= output[i - 1]! : v <= output[i - 1]!),
        );
        const average =
          new Set(values).size === values.length &&
          output.every(
            (v, i) =>
              i === 0 ||
              i === output.length - 1 ||
              v !== (output[i - 1]! + output[i + 1]!) / 2,
          );
        expect(
          validAlternativeJsonOutput(
            "wiggle-permutation-v1",
            { values },
            output,
          ),
        ).toBe(wiggle);
        expect(
          validAlternativeJsonOutput(
            "non-average-permutation-v1",
            { values },
            output,
          ),
        ).toBe(average);
      }
    for (const actual of [
      [0, 1, 1, 2],
      [0, 0, 1, 3],
      [0, 0, 1, 2, 2],
    ])
      expect(
        validAlternativeJsonOutput(
          "wiggle-permutation-v1",
          { values: [0, 0, 1, 2] },
          actual,
        ),
      ).toBe(false);
  });
  it("checks general peak indices and rejects corrupt input domains", () => {
    expect(
      matchesJsonFixture(
        "peak-index-v1",
        { values: Array.from({ length: 1025 }, (_, i) => i % 2) },
        1,
        1,
      ),
    ).toBe(false);
    for (let length = 1; length <= 6; length++)
      for (let encoded = 0; encoded < 3 ** length; encoded++) {
        let remaining = encoded;
        const values = Array.from({ length }, () => {
          const value = (remaining % 3) - 1;
          remaining = Math.floor(remaining / 3);
          return value;
        });
        if (values.some((v, i) => i > 0 && v === values[i - 1])) continue;
        for (let index = 0; index < length; index++)
          expect(
            validAlternativeJsonOutput("peak-index-v1", { values }, index),
          ).toBe(
            values[index]! > (values[index - 1] ?? -Infinity) &&
              values[index]! > (values[index + 1] ?? -Infinity),
          );
      }
    for (const input of [
      { values: [] },
      { values: Array(1) },
      { values: [1, 1] },
      { values: [NaN] },
      { values: [1_000_001] },
      { values: Array(1001).fill(1) },
      null,
    ])
      expect(validAlternativeJsonOutput("peak-index-v1", input, 0)).toBe(false);
    expect(matchesJsonFixture("exact-json-v1", {}, [1, 2], [2, 1])).toBe(false);
  });
  it("rejects underflow and rounded decimal outputs before they can equal a different expected number", () => {
    for (const token of [
      "1e-400",
      "-1e-400",
      "1.00000000000000001",
      "9007199254740991.00000001",
      "1e-999999999999999999999",
    ])
      expect(() => parseCandidateJson(bytes(token))).toThrow("JSON_NUMBER");
    for (const token of [
      "-0",
      "0e999999999999999999999",
      "1.0",
      "1e0",
      "100e-2",
      "0.0000010000",
      "0.30000000000000004",
    ])
      expect(canonicalJson(parseCandidateJson(bytes(token)))).toBe(
        canonicalJson(JSON.parse(token)),
      );
    const underflow = gradeCompletedJson(
      job,
      dispatch,
      authority,
      bank,
      receipt,
      [outputs[0]!, { ...outputs[1]!, stdout: bytes("1e-400") }],
    );
    const rounded = gradeCompletedJson(
      job,
      dispatch,
      authority,
      bank,
      receipt,
      [
        {
          ...outputs[0]!,
          stdout: bytes('{"a":1.00000000000000001,"b":[true,null]}'),
        },
        outputs[1]!,
      ],
    );
    for (const result of [underflow, rounded])
      expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
        "RUNTIME_ERROR",
      );
  });
  it("bounds complete-bank input and aggregate output independently", () => {
    expect(() => canonicalInputJson("x".repeat(262144))).toThrow("JSON_LIMIT");
    const oversized = {
      ...bank,
      cases: Array.from({ length: 12 }, (_, i) => ({
        caseId: "case-" + String(i).padStart(4, "0"),
        input: "x".repeat(200000),
        expected: null,
      })),
    };
    expect(() => fixtureBankDigest(oversized)).toThrow("BANK_LIMIT");
    expect(() =>
      fixtureBankDigest({
        ...bank,
        cases: bank.cases.map((c) => ({ ...c, expected: "x".repeat(40000) })),
      }),
    ).toThrow("BANK_LIMIT");
    const padded = outputs.map((o) => ({
      ...o,
      stdout: bytes(" ".repeat(33000) + new TextDecoder().decode(o.stdout)),
    }));
    const result = gradeCompletedJson(
      job,
      dispatch,
      authority,
      bank,
      receipt,
      padded,
    );
    expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
      "RUNTIME_ERROR",
    );
  });
  it("accepts all exact values only with an immutable qualified suite/runtime and complete bound receipt", () => {
    const result = gradeCompletedJson(job, dispatch, authority, bank, receipt, [
      outputs[1]!,
      { ...outputs[0]!, stdout: bytes('{"b":[true,null],"a":1.0}') },
    ]);
    expect(result.kind).toBe("GRADED");
    if (result.kind !== "GRADED") throw Error("expected synthetic grade");
    expect(result.evaluation).toEqual({
      ownerUid: job.ownerUid,
      requestId: job.requestId,
      binding: job.binding,
      verdict: "ACCEPTED",
    });
    expect(JSON.stringify(result)).not.toContain("owner-fixture-only");
    expect(JSON.stringify(result)).not.toContain("expected");
  });
  it("never treats a candidate-supplied accepted flag or an approximate result as a verdict", () => {
    for (const stdout of [
      bytes('{"accepted":true}'),
      bytes('{"a":1,"b":[null,true]}'),
      bytes('{"a":1.0001,"b":[true,null]}'),
    ]) {
      const result = gradeCompletedJson(
        job,
        dispatch,
        authority,
        bank,
        receipt,
        [{ ...outputs[0]!, stdout }, outputs[1]!],
      );
      expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
        "WRONG_ANSWER",
      );
    }
  });
  it("rejects unqualified or altered suites and unqualified runtime identities", () => {
    expect(
      gradeCompletedJson(
        job,
        dispatch,
        { ...authority, qualifiedSuiteDigests: [] },
        bank,
        receipt,
        outputs,
      ),
    ).toEqual({ kind: "REJECTED", category: "UNQUALIFIED" });
    expect(
      gradeCompletedJson(
        job,
        dispatch,
        { ...authority, qualifiedRuntimeImages: {} },
        bank,
        receipt,
        outputs,
      ),
    ).toEqual({ kind: "REJECTED", category: "UNQUALIFIED" });
    const changed = structuredClone(bank);
    changed.cases[0]!.expected = true;
    expect(
      gradeCompletedJson(job, dispatch, authority, changed, receipt, outputs),
    ).toEqual({ kind: "REJECTED", category: "UNQUALIFIED" });
    const invalid = structuredClone(bank);
    invalid.cases[1]!.caseId = invalid.cases[0]!.caseId;
    expect(
      gradeCompletedJson(job, dispatch, authority, invalid, receipt, outputs),
    ).toEqual({ kind: "REJECTED", category: "INVALID_SUITE" });
    expect(
      gradeCompletedJson(
        job,
        dispatch,
        authority,
        { ...bank, accepted: true },
        receipt,
        outputs,
      ),
    ).toEqual({ kind: "REJECTED", category: "INVALID_SUITE" });
  });
  it("binds source,suite,runtime,image,dispatch and owner/request; refuses pre-dispatch grades", () => {
    for (const changed of [
      {
        ...receipt,
        binding: { ...receipt.binding, sourceHash: "a".repeat(64) },
      },
      { ...receipt, binding: { ...receipt.binding, testRevision: "other-v1" } },
      {
        ...receipt,
        binding: { ...receipt.binding, runtimeRevision: "other-v1" },
      },
      { ...receipt, imageId: "im-other" },
      { ...receipt, dispatchId: "b".repeat(64) },
    ])
      expect(
        gradeCompletedJson(job, dispatch, authority, bank, changed, outputs),
      ).toEqual({ kind: "REJECTED", category: "STALE_BINDING" });
    expect(
      gradeCompletedJson(
        { ...job, ownerUid: "otherOwner" },
        dispatch,
        authority,
        bank,
        receipt,
        outputs,
      ),
    ).toEqual({ kind: "REJECTED", category: "STALE_BINDING" });
    expect(
      gradeCompletedJson(
        { ...job, state: "PREPARED" },
        dispatch,
        authority,
        bank,
        receipt,
        outputs,
      ),
    ).toEqual({ kind: "REJECTED", category: "INCOMPLETE_RECEIPT" });
    expect(
      gradeCompletedJson(
        { ...job, binding: { ...job.binding, testRevision: "other-v1" } },
        dispatch,
        authority,
        bank,
        receipt,
        outputs,
      ),
    ).toEqual({ kind: "REJECTED", category: "STALE_BINDING" });
  });
  it("missing,duplicate,extra,unknown and malformed case receipts remain infrastructure rejections", () => {
    for (const changed of [
      [],
      [outputs[0]!],
      [outputs[0]!, outputs[0]!],
      [...outputs, outputs[0]!],
      [outputs[0]!, { ...outputs[1]!, caseId: "case-9999" }],
      [outputs[0]!, { ...outputs[1]!, exitCode: NaN }],
    ])
      expect(
        gradeCompletedJson(job, dispatch, authority, bank, receipt, changed),
      ).toEqual({ kind: "REJECTED", category: "INCOMPLETE_RECEIPT" });
    for (const changed of [
      { ...receipt, state: "UNKNOWN" },
      { ...receipt, accepted: true },
      { ...receipt, providerReceiptId: "" },
    ])
      expect(
        gradeCompletedJson(job, dispatch, authority, bank, changed, outputs),
      ).toEqual({ kind: "REJECTED", category: "INCOMPLETE_RECEIPT" });
  });
  it("protocol or process failure gives a sanitized runtime error with deterministic precedence", () => {
    for (const stdout of [
      bytes("debug\n0"),
      bytes('{"a":1,"a":2}'),
      bytes("null null"),
      bytes("1e400"),
      bytes("[".repeat(40)),
      new Uint8Array([0xff]),
      bytes('"' + "x".repeat(65536) + '"'),
    ]) {
      const result = gradeCompletedJson(
        job,
        dispatch,
        authority,
        bank,
        receipt,
        [
          { ...outputs[0]!, stdout },
          { ...outputs[1]!, stdout: bytes("1") },
        ],
      );
      expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
        "RUNTIME_ERROR",
      );
      expect(JSON.stringify(result)).not.toContain("debug");
    }
    const result = gradeCompletedJson(job, dispatch, authority, bank, receipt, [
      { ...outputs[1]!, exitCode: 1 },
      { ...outputs[0]!, stdout: bytes("false") },
    ]);
    expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
      "RUNTIME_ERROR",
    );
  });
  it("parses ordinary JSON and preserves prototype-like keys as inert data", () => {
    for (const json of [
      "null",
      "false",
      "-0",
      "1e-3",
      "[]",
      "{}",
      '[1,"a\\\"b",null]',
      '{"__proto__":{"polluted":true},"constructor":2}',
    ])
      expect(canonicalJson(parseCandidateJson(bytes(json)))).toBe(
        canonicalJson(JSON.parse(json)),
      );
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    for (const json of [
      "01",
      "+1",
      "[1,]",
      '{"a":1,}',
      '{"a":1,"\\u0061":2}',
      '"\\x41"',
      '"\n"',
      "\ufeff0",
      "undefined",
    ])
      expect(() => parseCandidateJson(bytes(json))).toThrow();
  });
  it("bounds canonicalization without invoking getters, accepting sparse arrays or losing unknown values", () => {
    let called = false;
    const getter = Object.defineProperty({}, "a", {
      enumerable: true,
      get() {
        called = true;
        return 1;
      },
    });
    const hidden = Object.defineProperty({}, "hidden", { value: 1 });
    const circular: unknown[] = [];
    circular.push(circular);
    for (const raw of [
      getter,
      hidden,
      circular,
      Array(2),
      [undefined],
      NaN,
      Infinity,
      9007199254740992,
      new Date(),
      { a: () => 1 },
      "\u0000".repeat(12000),
      Array(12001).fill(0),
    ])
      expect(() => canonicalJson(raw)).toThrow();
    expect(called).toBe(false);
    expect(() =>
      canonicalJson(Array.from({ length: 10000 }, () => "abcdefghij")),
    ).toThrow("JSON_LIMIT");
  });
  it("detaches a bank once before qualification hash and comparison to prevent accessor changes between reads", () => {
    let reads = 0;
    const changing = {
      ...bank,
      cases: [
        {
          ...bank.cases[0],
          get expected() {
            reads++;
            return reads === 1 ? { a: 1, b: [true, null] } : true;
          },
        },
        bank.cases[1]!,
      ],
    };
    const result = gradeCompletedJson(
      job,
      dispatch,
      authority,
      changing,
      receipt,
      outputs,
    );
    expect(reads).toBe(1);
    expect(result.kind === "GRADED" && result.evaluation.verdict).toBe(
      "ACCEPTED",
    );
  });
});

describe("Private deterministic author banks remain unqualified drafts", () => {
  authoredProblems.forEach((problem, i) =>
    it(problem.slug, () => {
      const kit = authoredKits[i]!,
        first = buildAuthorFixtureBank(problem, kit, 53197 + i),
        again = buildAuthorFixtureBank(problem, kit, 53197 + i);
      expect(first.stage).toBe("UNQUALIFIED_AUTHOR_DRAFT");
      expect(first).toEqual(again);
      expect(first.digest).toBe(fixtureBankDigest(first.bank));
      expect(first.bank.problemRevision).toBe(problem.revision);
      expect(
        new Set(first.bank.cases.map((c) => canonicalInputJson(c.input))).size,
      ).toBe(first.bank.cases.length);
      for (const e of problem.examples)
        expect(
          first.bank.cases.some(
            (c) =>
              canonicalInputJson(c.input) === canonicalInputJson(e.input) &&
              matchesJsonFixture(
                problem.comparison,
                c.input,
                c.expected,
                e.output,
              ),
          ),
        ).toBe(true);
    }),
  );
});
