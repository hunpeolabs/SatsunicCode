import { currentPublicRevisions } from "../../content/original/dsa/public-revisions";
import { mathGeometryKits } from "../../content/private/dsa/math-geometry";
import mathGeometryInvalid from "../../content/private/dsa/math-geometry-negative-cases.json";
import { greedyBitKits } from "../../content/private/dsa/greedy-bit";
import greedyBitInvalid from "../../content/private/dsa/greedy-bit-negative-cases.json";
import { triesHeapKits } from "../../content/private/dsa/tries-heap";
import triesHeapInvalid from "../../content/private/dsa/tries-heap-negative-cases.json";
import { backtrackingIntervalsKits } from "../../content/private/dsa/backtracking-intervals";
import backtrackingIntervalsInvalid from "../../content/private/dsa/backtracking-intervals-negative-cases.json";
import { graphsAKits } from "../../content/private/dsa/graphs-a";
import graphsAInvalid from "../../content/private/dsa/graphs-a-negative-cases.json";
import { graphsBKits } from "../../content/private/dsa/graphs-b";
import graphsBInvalid from "../../content/private/dsa/graphs-b-negative-cases.json";
import { dp1dKits } from "../../content/private/dsa/dp-1d";
import dp1dInvalid from "../../content/private/dsa/dp-1d-negative-cases.json";
import { dp2dKits } from "../../content/private/dsa/dp-2d";
import dp2dInvalid from "../../content/private/dsa/dp-2d-negative-cases.json";
import { describe, expect, it } from "vitest";
import { z } from "zod/v3";
import metadata from "../../content/reference/neetcode-catalog.json";
import { arraysAKits } from "../../content/private/dsa/arrays-a";
import { arraysBKits } from "../../content/private/dsa/arrays-b";
import { arraysCKits } from "../../content/private/dsa/arrays-c";
import { twoPointerKits } from "../../content/private/dsa/two-pointers";
import { slidingWindowKits } from "../../content/private/dsa/sliding-window";
import { matchesJsonFixture } from "../../functions/src/execution/json-grader";
import { authoredProblems } from "../../content/original/dsa/authored";
import { authoredKits } from "../../content/private/dsa/authored";
import { stackKits } from "../../content/private/dsa/stack";
import stackInvalid from "../../content/private/dsa/stack-negative-cases.json";
import { binarySearchKits } from "../../content/private/dsa/binary-search";
import binarySearchInvalid from "../../content/private/dsa/binary-search-negative-cases.json";
import { linkedListKits } from "../../content/private/dsa/linked-list";
import linkedListInvalid from "../../content/private/dsa/linked-list-negative-cases.json";
import { treesAKits } from "../../content/private/dsa/trees-a";
import { treesBKits } from "../../content/private/dsa/trees-b";
import treesAInvalid from "../../content/private/dsa/trees-a-negative-cases.json";
import treesBInvalid from "../../content/private/dsa/trees-b-negative-cases.json";
import {
  authorKit,
  seededAuthorRandom,
} from "../../content/private/dsa/author-kit";
const problems = authoredProblems,
  kits = authoredKits;

describe("Original DSA content: trusted author reference/oracle checks, no student execution", () => {
  it("rejects malformed new topic fixtures without throwing and rejects unknown root fields", () => {
    for (const [group, invalid, multiple] of [
      [triesHeapKits, triesHeapInvalid, false],
      [greedyBitKits, greedyBitInvalid, true],
      [mathGeometryKits, mathGeometryInvalid, false],
      [backtrackingIntervalsKits, backtrackingIntervalsInvalid, false],
      [graphsAKits, graphsAInvalid, true],
      [graphsBKits, graphsBInvalid, true],
      [dp1dKits, dp1dInvalid, true],
      [dp2dKits, dp2dInvalid, false],
    ] as const) {
      const bad: Record<string, unknown> = invalid;
      expect(Object.keys(bad).sort()).toEqual(group.map(k => k.slug).sort());
      for (const kit of group) {
        expect(kit.schema.safeParse(kit.maximumCase).success).toBe(true);
        const inputs = multiple ? bad[kit.slug] as unknown[] : [bad[kit.slug]];
        for (const input of inputs) expect(kit.schema.safeParse(input).success).toBe(false);
        expect(kit.schema.safeParse({...(kit.maximumCase as object), unrecognized:true}).success).toBe(false);
      }
    }
  });
  it("rejects every invalid Tree fixture and unknown fields added to valid inputs", () => {
    for (const [group, invalid] of [
      [treesAKits, treesAInvalid],
      [treesBKits, treesBInvalid],
    ] as const) {
      const bad: Record<string, unknown[]> = invalid;
      expect(Object.keys(bad).sort()).toEqual(group.map((k) => k.slug).sort());
      for (const kit of group) {
        expect(kit.schema.safeParse(kit.maximumCase).success).toBe(true);
        for (const input of bad[kit.slug]!)
          expect(kit.schema.safeParse(input).success).toBe(false);
        expect(
          kit.schema.safeParse({
            ...(kit.maximumCase as object),
            unrecognized: true,
          }).success,
        ).toBe(false);
      }
    }
  });
  it("decodes malformed tree grammars into an explicit error,including numeric line terminators", () => {
    const codec = treesBKits.find(
      (k) => k.slug === "serialize-and-deserialize-binary-tree",
    )!;
    for (const encoded of [
      "T1|",
      "T1|1,#",
      "T1|#,#",
      "T1|01,#,#",
      "T1|-0,#,#",
      "T1|1000001,#,#",
      "T2|#",
      ...["\n", "\r", "\u2028", "\u2029"].map((s) => "T1|1" + s + ",#,#"),
    ]) {
      const input = { op: "decode", encoded };
      expect(codec.reference(input)).toEqual({
        ok: false,
        error: "INVALID_ENCODING",
      });
      expect(codec.oracle(input)).toEqual({
        ok: false,
        error: "INVALID_ENCODING",
      });
    }
  });
  it("rejects malformed Linked List graphs,states and unknown root fields", () => {
    const bad: Record<string, unknown> = linkedListInvalid;
    expect(Object.keys(bad).sort()).toEqual(
      linkedListKits.map((k) => k.slug).sort(),
    );
    for (const kit of linkedListKits) {
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
      expect(
        kit.schema.safeParse({
          ...(kit.maximumCase as object),
          unrecognized: true,
        }).success,
      ).toBe(false);
    }
    const intersection = linkedListKits.find(
      (k) => k.slug === "intersection-of-two-linked-lists",
    )!;
    for (const input of [
      { values: [1, 2], next: [1, 0], headA: 0, headB: 1 },
      { values: [1, 2], next: [null, null], headA: 0, headB: 0 },
      { values: [1], next: [2], headA: 0, headB: null },
      { values: [], next: [], headA: 0, headB: null },
    ])
      expect(intersection.schema.safeParse(input).success).toBe(false);
    const copy = linkedListKits.find(
      (k) => k.slug === "copy-list-with-random-pointer",
    )!;
    for (const input of [
      { nodes: [{ value: 1, next: 0, random: null }], head: 0 },
      { nodes: [{ value: 1, next: null, random: 1 }], head: 0 },
      { nodes: [{ value: 1, next: null, random: null }], head: null },
    ])
      expect(copy.schema.safeParse(input).success).toBe(false);
  });
  it("rejects every Binary Search negative fixture and unknown root keys", () => {
    const bad: Record<string, unknown[]> = binarySearchInvalid;
    expect(Object.keys(bad).sort()).toEqual(
      binarySearchKits.map((k) => k.slug).sort(),
    );
    for (const kit of binarySearchKits) {
      expect(bad[kit.slug]!.length).toBeGreaterThan(0);
      for (const input of bad[kit.slug]!)
        expect(kit.schema.safeParse(input).success).toBe(false);
      expect(
        kit.schema.safeParse({
          ...(kit.maximumCase as object),
          unrecognized: true,
        }).success,
      ).toBe(false);
    }
  });
  it("rejects Stack invalid operation states,grammars,duplicates and bounds", () => {
    const bad: Record<string, unknown> = stackInvalid;
    expect(Object.keys(bad).sort()).toEqual(
      stackKits.map((k) => k.slug).sort(),
    );
    for (const kit of stackKits)
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
    const decoder = stackKits.find((k) => k.slug === "decode-string")!;
    for (const encoded of [
      "0[a]",
      "01[a]",
      "1[]",
      "2[a",
      "a]",
      "1[".repeat(11) + "a" + "]".repeat(11),
      "20[" + "a".repeat(51) + "]",
    ])
      expect(decoder.schema.safeParse({ encoded }).success).toBe(false);
    const nested = { encoded: "1[".repeat(10) + "a" + "]".repeat(10) };
    expect(decoder.reference(nested)).toBe("a");
    expect(decoder.oracle(nested)).toBe("a");
    const rpn = stackKits.find(
      (k) => k.slug === "evaluate-reverse-polish-notation",
    )!;
    for (const tokens of [
      [],
      ["1", "2"],
      ["+"],
      ["00"],
      ["-0"],
      ["1", "0", "/"],
      ["1000", "1000", "*", "1000", "*", "1000", "*"],
    ])
      expect(rpn.schema.safeParse({ tokens }).success).toBe(false);
    const fleet = stackKits.find((k) => k.slug === "car-fleet")!;
    expect(
      fleet.schema.safeParse({
        target: 10,
        cars: [
          { position: 1, speed: 1 },
          { position: 1, speed: 2 },
        ],
      }).success,
    ).toBe(false);
  });
  it("rejects sliding-window invalid ranges,alphabet,ordering and cardinality", () => {
    const bad: Record<string, unknown> = {
      "best-time-to-buy-and-sell-stock": { prices: [-1] },
      "contains-duplicate-ii": { values: [1], k: -1 },
      "number-of-sub-arrays-of-size-k-and-average-greater-than-or-equal-to-threshold":
        { values: [1], k: 0, threshold: 0 },
      "longest-substring-without-repeating-characters": { text: "a\n" },
      "longest-repeating-character-replacement": { text: "a", k: 1 },
      "permutation-in-string": { text: "a", pattern: "A" },
      "frequency-of-the-most-frequent-element": {
        values: [1],
        k: 1_000_000_001,
      },
      "fruit-into-baskets": { fruits: [1.5] },
      "maximum-number-of-vowels-in-a-substring-of-given-length": {
        text: "a",
        k: 0,
      },
      "minimum-number-of-flips-to-make-the-binary-string-alternating": {
        bits: "012",
      },
      "minimum-size-subarray-sum": { values: [0], target: 1 },
      "find-k-closest-elements": { values: [2, 1], k: 1, x: 0 },
      "minimum-operations-to-reduce-x-to-zero": { values: [1], x: -1 },
      "minimum-window-substring": { text: "a", pattern: "é" },
      "sliding-window-maximum": { values: [1], k: 1001 },
    };
    expect(Object.keys(bad).sort()).toEqual(
      slidingWindowKits.map((k) => k.slug).sort(),
    );
    for (const kit of slidingWindowKits)
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
    const closest = slidingWindowKits.find(
      (k) => k.slug === "find-k-closest-elements",
    )!;
    expect(closest.schema.safeParse({ values: [1], k: 2, x: 0 }).success).toBe(
      false,
    );
    expect(
      closest.schema.safeParse({ values: [1], k: 1, x: 1.5 }).success,
    ).toBe(false);
  });
  it("checks every binary rotation through length8 against separately enumerated rotations", () => {
    const kit = slidingWindowKits.find(
      (k) =>
        k.slug ===
        "minimum-number-of-flips-to-make-the-binary-string-alternating",
    )!;
    for (let length = 0; length <= 8; length++)
      for (let mask = 0; mask < 2 ** length; mask++) {
        const bits = length ? mask.toString(2).padStart(length, "0") : "";
        expect(kit.reference({ bits })).toBe(kit.oracle({ bits }));
      }
  });
  it("rejects two-pointer ordering,cardinality,character and cross-field violations", () => {
    const bad: Record<string, unknown> = {
      "valid-palindrome": { text: "é" },
      "valid-palindrome-ii": { text: "a1" },
      "minimum-difference-between-highest-and-lowest-of-k-scores": {
        scores: [1],
        k: 2,
      },
      "merge-strings-alternately": { a: "A", b: "b" },
      "reverse-string": { text: "a\n" },
      "merge-sorted-array": { a: [2, 1], b: [] },
      "move-zeroes": { values: [null] },
      "remove-duplicates-from-sorted-array": { values: [2, 1] },
      "remove-duplicates-from-sorted-array-ii": { values: [3, 2, 2] },
      "two-sum-ii-input-array-is-sorted": { values: [1, 2], target: 2_000_001 },
      "3sum": { values: Array(101).fill(0) },
      "4sum": { values: [1, 2, 3, 4], target: 4_000_001 },
      "container-with-most-water": { heights: [-1] },
      "number-of-subsequences-that-satisfy-the-given-sum-condition": {
        values: [1.5],
        target: 2,
      },
      "rotate-array": { values: [1], k: -1 },
      "array-with-elements-not-equal-to-average-of-neighbors": {
        values: [1, 1],
      },
      "boats-to-save-people": { weights: [3], limit: 2 },
      "trapping-rain-water": { heights: [1_000_001] },
    };
    expect(Object.keys(bad).sort()).toEqual(
      twoPointerKits.map((k) => k.slug).sort(),
    );
    for (const kit of twoPointerKits)
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
  });
  it("cross-checks boat optimality and subsequence counts with exhaustive small independent searches", () => {
    const boat = twoPointerKits.find((k) => k.slug === "boats-to-save-people")!,
      subsequence = twoPointerKits.find(
        (k) =>
          k.slug ===
          "number-of-subsequences-that-satisfy-the-given-sum-condition",
      )!,
      r = seededAuthorRandom(62483);
    const bruteBoats = (weights: number[], limit: number): number => {
      if (!weights.length) return 0;
      const first = weights[0]!,
        rest = weights.slice(1);
      let best = 1 + bruteBoats(rest, limit);
      for (let i = 0; i < rest.length; i++)
        if (first + rest[i]! <= limit)
          best = Math.min(
            best,
            1 +
              bruteBoats(
                rest.filter((_, j) => i !== j),
                limit,
              ),
          );
      return best;
    };
    for (let trial = 0; trial < 40; trial++) {
      const limit = r.int(1, 10),
        weights = Array.from({ length: r.int(0, 8) }, () => r.int(1, limit)),
        expected = bruteBoats(weights, limit);
      expect(boat.reference({ weights, limit })).toBe(expected);
      expect(boat.oracle({ weights, limit })).toBe(expected);
      const values = Array.from({ length: r.int(0, 9) }, () => r.int(-3, 3)),
        target = r.int(-6, 6);
      let count = 0;
      for (let mask = 1; mask < 2 ** values.length; mask++) {
        const selected = values.filter((_, i) => mask & (1 << i));
        if (Math.min(...selected) + Math.max(...selected) <= target) count++;
      }
      expect(subsequence.reference({ values, target })).toBe(count);
      expect(subsequence.oracle({ values, target })).toBe(count);
    }
  });
  it("rejects third-batch invalid data, bounds and state transitions", () => {
    const bad: Record<string, unknown> = {
      "find-the-index-of-the-first-occurrence-in-a-string": {
        text: "a",
        needle: "A",
      },
      "wiggle-sort": { values: [null] },
      "largest-number": { values: [-1] },
      "continuous-subarray-sum": { values: [1], k: 1001 },
      "push-dominoes": { dominoes: "Rr" },
      "repeated-dna-sequences": { dna: "acgt" },
      "insert-delete-getrandom-o1": { operations: [{ op: "random", draw: 1 }] },
      "check-if-a-string-contains-all-binary-codes-of-size-k": {
        bits: "01",
        k: 0,
      },
      "range-sum-query-2d-immutable": { matrix: [[1], [2, 3]], queries: [] },
      "non-decreasing-array": { values: Array(1001).fill(1) },
      "first-missing-positive": { values: [1.5] },
      "sign-of-the-product-of-an-array": { values: [1_000_001] },
      "find-the-difference-of-two-arrays": { a: [1], b: ["1"] },
      "design-parking-system": {
        capacity: { big: 1, medium: 0, small: 0 },
        cars: [4],
      },
      "number-of-zero-filled-subarrays": { values: [false] },
      "optimal-partition-of-string": { text: "a a" },
      "design-underground-system": {
        operations: [{ op: "checkOut", id: 1, station: "A", time: 2 }],
      },
      "minimum-penalty-for-a-shop": { customers: "Yn" },
      "text-justification": { words: ["long"], width: 3 },
      "naming-a-company": { ideas: ["ax", "ax"] },
    };
    expect(Object.keys(bad).sort()).toEqual(
      arraysCKits.map((k) => k.slug).sort(),
    );
    for (const kit of arraysCKits)
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
    const transit = arraysCKits.find(
      (k) => k.slug === "design-underground-system",
    )!;
    for (const operations of [
      [
        { op: "checkIn", id: 1, station: "A", time: 2 },
        { op: "checkIn", id: 1, station: "B", time: 3 },
      ],
      [
        { op: "checkIn", id: 1, station: "A", time: 2 },
        { op: "checkOut", id: 1, station: "B", time: 2 },
      ],
      [
        { op: "checkIn", id: 1, station: "A", time: 2 },
        { op: "checkIn", id: 2, station: "B", time: 1 },
      ],
      [
        { op: "checkIn", id: 1, station: "A", time: 2 },
        { op: "checkOut", id: 1, station: "B", time: 3 },
        { op: "checkOut", id: 1, station: "C", time: 4 },
      ],
      [{ op: "checkIn", id: 1, station: "A", time: 2, extra: true }],
    ])
      expect(transit.schema.safeParse({ operations }).success).toBe(false);
    const rectangles = arraysCKits.find(
      (k) => k.slug === "range-sum-query-2d-immutable",
    )!;
    for (const input of [
      { matrix: [], queries: [[0, 0, 0, 0]] },
      { matrix: [[1]], queries: [[0, 0, 1, 0]] },
      { matrix: [[1, 2]], queries: [[0, 1, 0, 0]] },
    ])
      expect(rectangles.schema.safeParse(input).success).toBe(false);
  });
  it("rejects second-batch type, bounds, nested-operation and cross-field violations", () => {
    const bad: Record<string, unknown> = {
      "word-pattern": { pattern: "a", words: [""] },
      "design-hashset": { operations: [{ op: "add", value: -1 }] },
      "design-hashmap": { operations: [{ op: "get", key: 1, value: 2 }] },
      "sort-an-array": { values: Array(1001).fill(1) },
      "top-k-frequent-elements": { values: [1], k: 2 },
      "product-of-array-except-self": { values: Array(20).fill(10) },
      "valid-sudoku": { board: Array(8).fill(".........") },
      "encode-and-decode-strings": { mode: "encode", data: Array(21).fill("") },
      "longest-consecutive-sequence": { values: [0.5] },
      "sort-colors": { colors: [3] },
      "encode-and-decode-tinyurl": {
        operations: [{ op: "encode", url: "http://example.com/x" }],
      },
      "brick-wall": { wall: [[1], [2]] },
      "best-time-to-buy-and-sell-stock-ii": { prices: [-1] },
      "subarray-sum-equals-k": { values: [1001], k: 0 },
      "unique-length-3-palindromic-subsequences": { text: "A" },
      "minimum-number-of-swaps-to-make-the-string-balanced": {
        brackets: "[[]",
      },
      "number-of-pairs-of-interchangeable-rectangles": { rectangles: [[0, 1]] },
      "maximum-product-of-the-length-of-two-palindromic-subsequences": {
        text: "a".repeat(13),
      },
      "grid-game": { grid: [[1, 2], [1]] },
      "find-all-anagrams-in-a-string": { text: "ab", pattern: "" },
    };
    expect(Object.keys(bad).sort()).toEqual(
      arraysBKits.map((k) => k.slug).sort(),
    );
    for (const kit of arraysBKits)
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
  });
  it("rejects per-problem bounds, character and cross-field violations", () => {
    const bad: Record<string, unknown> = {
      "contains-duplicate": { values: [1_000_001] },
      "valid-anagram": { a: "é", b: "e" },
      "concatenation-of-array": { values: Array(1001).fill(0) },
      "replace-elements-with-greatest-element-on-right-side": {
        values: [null],
      },
      "is-subsequence": { small: "A", large: "a" },
      "length-of-last-word": { text: "a\tb" },
      "two-sum": { values: [1], target: 1_000_001 },
      "longest-common-prefix": { words: Array(100).fill("a".repeat(11)) },
      "group-anagrams": { words: ["a".repeat(101)] },
      "pascals-triangle": { rows: 26 },
      "remove-element": { values: [1], remove: 0.5 },
      "unique-email-addresses": { emails: ["+a@demo.com"] },
      "isomorphic-strings": { a: "A", b: "B" },
      "can-place-flowers": { bed: [1, 1], count: 0 },
      "majority-element": { values: [Number.MAX_SAFE_INTEGER + 1] },
      "next-greater-element-i": { values: [1], queries: [2] },
      "find-pivot-index": { values: ["1"] },
      "range-sum-query-immutable": { values: [1], queries: [[0, 1]] },
      "find-all-numbers-disappeared-in-an-array": { values: [2] },
      "maximum-number-of-balloons": { text: "a".repeat(1001) },
    };
    expect(Object.keys(bad).sort()).toEqual(
      arraysAKits.map((k) => k.slug).sort(),
    );
    for (const kit of arraysAKits)
      expect(kit.schema.safeParse(bad[kit.slug]).success).toBe(false);
  });
  it("freezes parsed reference/oracle inputs; deliberately wrong author models are isolated copies", () => {
    const schema = z.object({ values: z.array(z.number()) }).strict();
    const mutate = (input: { values: number[] }) => {
      input.values.push(9);
      return input.values;
    };
    const kit = authorKit(
      "guard-regression",
      schema,
      mutate,
      mutate,
      mutate,
      () => ({ values: [] }),
      { values: [] },
    );
    const input = { values: [1] };
    expect(() => kit.reference(input)).toThrow();
    expect(() => kit.oracle(input)).toThrow();
    expect(kit.wrong(input)).toEqual([1, 9]);
    expect(input.values).toEqual([1]);
  });
  it("binds concrete independently authored contracts to exact catalog identities, with grading disabled", () => {
    expect(problems).toHaveLength(420);
    expect(new Set(problems.map((p) => p.slug)).size).toBe(420);
    expect(new Set(problems.map((p) => p.revision)).size).toBe(420);
    expect(kits.map((k) => k.slug)).toEqual(problems.map((p) => p.slug));
    for (const p of problems) {
      expect(metadata.find((m) => m.slug === p.slug)?.title).toBe(p.title.en);
      expect(p.revision).toBe(currentPublicRevisions[p.slug]);
      expect(p.gradingAvailable).toBe(false);
      expect(p.authorship).toBe("INDEPENDENT_DRAFT_REVIEW_REQUIRED");
      expect(p.examples.length).toBeGreaterThanOrEqual(3);
      for (const locale of ["vi", "en"] as const) {
        expect(p.statement[locale].length).toBeGreaterThan(40);
        expect(p.constraints[locale].length).toBeGreaterThan(20);
        expect(p.hints[0]?.[locale].length).toBeGreaterThan(15);
        expect(p.solution[locale].length).toBeGreaterThan(40);
      }
      expect(Object.keys(p.starters).sort()).toEqual([
        "java",
        "javascript",
        "python",
        "typescript",
      ]);
      expect(p.interface).toBe("json-solve-v1");
      expect(p.starters.java).toContain("fractional numbers: Double");
      expect(p.starters.java).toContain("fractions with Number.doubleValue()");
    }
  });
  problems.forEach((problem, index) =>
    it(`${problem.slug}: public examples,200 seeded cases,maximum bounds and a specific wrong model`, () => {
      const kit = kits[index]!;
      const random = seededAuthorRandom(76129 + index);
      const inputs = [
        ...problem.examples.map((e) => e.input),
        kit.maximumCase,
        ...Array.from({ length: 200 }, () => kit.random(random)),
      ];
      if (problem.slug === "two-sum")
        inputs.push({ values: [1, 4, 6, 9], target: 10 });
      if (problem.slug === "insert-delete-getrandom-o1")
        inputs.push({
          operations: [
            ...Array.from({ length: 50 }, (_, i) => ({
              op: "insert",
              value: i,
            })),
            { op: "random", draw: 0.58 },
            { op: "remove", value: 0 },
            { op: "random", draw: 0 },
            { op: "random", draw: 0.9999999999999999 },
          ],
        });
      if (problem.slug === "design-underground-system")
        inputs.push({
          operations: [
            { op: "checkIn", id: 1, station: "A", time: 0 },
            { op: "checkIn", id: 2, station: "A", time: 0 },
            { op: "checkOut", id: 2, station: "B", time: 3 },
            { op: "checkOut", id: 1, station: "B", time: 7 },
            { op: "average", from: "A", to: "B" },
            { op: "average", from: "B", to: "A" },
            { op: "checkIn", id: 1, station: "B", time: 7 },
            { op: "checkOut", id: 1, station: "A", time: 9 },
            { op: "average", from: "B", to: "A" },
          ],
        });
      if (problem.slug === "text-justification")
        inputs.push({ words: ["a", "b", "c", "dddd"], width: 8 });
      if (problem.slug === "encode-and-decode-tinyurl") {
        const input = {
          operations: [
            { op: "encode", url: "HTTPS://example.com/a" },
            { op: "encode", url: "https://example.com/a" },
            { op: "decode", code: "u/1" },
            { op: "decode", code: "u/2" },
            { op: "encode", url: "HTTPS://example.com/a" },
          ],
        };
        inputs.push(input);
        const output = [
          "u/1",
          "u/2",
          "HTTPS://example.com/a",
          "https://example.com/a",
          "u/1",
        ];
        expect(kit.reference(input)).toEqual(output);
        expect(kit.oracle(input)).toEqual(output);
      }
      if (problem.slug === "encode-and-decode-strings")
        inputs.push(
          { mode: "decode", data: "" },
          { mode: "decode", data: "00:" },
          { mode: "decode", data: "0:".repeat(21) },
          { mode: "decode", data: "801:" + "a".repeat(801) },
          { mode: "encode", data: ['"', "\\", ":", "12:"] },
        );
      let detectedWrong = false;
      for (const input of inputs) {
        expect(kit.schema.safeParse(input).success).toBe(true);
        const before = structuredClone(input);
        const reference = kit.reference(input),
          oracle = kit.oracle(input);
        expect(
          matchesJsonFixture(problem.comparison, input, oracle, reference),
        ).toBe(true);
        expect(
          matchesJsonFixture(problem.comparison, input, oracle, oracle),
        ).toBe(true);
        expect(input).toEqual(before);
        expect(
          Buffer.byteLength(JSON.stringify(reference), "utf8"),
        ).toBeLessThanOrEqual(65536);
        if (
          !matchesJsonFixture(
            problem.comparison,
            input,
            oracle,
            kit.wrong(input),
          )
        )
          detectedWrong = true;
      }
      for (const e of problem.examples) {
        expect(
          matchesJsonFixture(
            problem.comparison,
            e.input,
            e.output,
            kit.reference(e.input),
          ),
        ).toBe(true);
        expect(
          matchesJsonFixture(
            problem.comparison,
            e.input,
            e.output,
            kit.oracle(e.input),
          ),
        ).toBe(true);
        expect(
          matchesJsonFixture(problem.comparison, e.input, e.output, e.output),
        ).toBe(true);
      }
      const valid = problem.examples[0]!.input;
      if (valid === null || typeof valid !== "object" || Array.isArray(valid))
        throw Error("Object fixture required");
      expect(kit.schema.safeParse({ ...valid, unexpected: true }).success).toBe(
        false,
      );
      expect(detectedWrong).toBe(true);
    }),
  );
});
