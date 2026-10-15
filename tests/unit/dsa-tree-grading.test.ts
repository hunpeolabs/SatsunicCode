import { describe, expect, it } from "vitest";
import { validateFlatTree } from "../../packages/domain/src/execution-tree";
import {
  matchesJsonFixture,
  fixtureBankDigest,
} from "../../functions/src/execution/json-grader";
import {
  JSON_COMPARISON_REVISION,
  type JsonComparisonPolicy,
} from "../../packages/domain/src/execution-comparison";

type Node = {
  id: number;
  value: number;
  left: number | null;
  right: number | null;
};
const node = (
  id: number,
  value: number,
  left: number | null = null,
  right: number | null = null,
): Node => ({ id, value, left, right });
const empty = { root: null, nodes: [] };
const original = { root: 0, nodes: [node(0, 2, 1, 2), node(1, 1), node(2, 3)] };
const relabeled = {
  root: 9,
  nodes: [node(7, 3), node(9, 2, 8, 7), node(8, 1)],
};
const compare = (
  policy: JsonComparisonPolicy,
  input: unknown,
  actual: unknown,
  expected: unknown = original,
) => matchesJsonFixture(policy, input, expected, actual);

describe("Dormant flat-tree grading: alternatives, corrupt graphs and policy binding", () => {
  it("accepts arbitrary node-array order and rejects cycles,orphans,shared children,invalid references and IDs", () => {
    expect(validateFlatTree(relabeled)?.nodes.size).toBe(3);
    for (const invalid of [
      { ...original, root: null },
      { ...empty, root: 0 },
      { ...original, root: 999 },
      { ...original, nodes: [...original.nodes, node(0, 4)] },
      { ...original, nodes: [...original.nodes, node(3, 4)] },
      { root: 0, nodes: [node(0, 2, 1, 1), node(1, 1)] },
      { root: 0, nodes: [node(0, 2, 99)] },
      { root: 0, nodes: [node(0, 2, 1), node(1, 1, 0)] },
      { root: 0, nodes: [node(0, 2), node(1, 1, 2), node(2, 3, 1)] },
      { root: 0, nodes: [node(0, 1_000_001)] },
      { root: 1000, nodes: [node(1000, 0)] },
      { ...original, extra: true },
      { root: 0, nodes: [{ ...node(0, 1), extra: true }] },
    ])
      expect(validateFlatTree(invalid)).toBeUndefined();
    let getterCalls = 0;
    const accessor: unknown[] = [];
    Object.defineProperty(accessor, "0", {
      enumerable: true,
      get() {
        getterCalls++;
        return node(0, 1);
      },
    });
    expect(validateFlatTree({ root: 0, nodes: accessor })).toBeUndefined();
    expect(getterCalls).toBe(0);
    expect(validateFlatTree({ root: 0, nodes: Array(1) })).toBeUndefined();
  });
  it("accepts all balanced BST constructions and rejects imbalance at an interior node and global-order violations", () => {
    const values = [1, 2, 3, 4];
    const one = {
      root: 0,
      nodes: [node(0, 2, 1, 2), node(1, 1), node(2, 3, null, 3), node(3, 4)],
    };
    const other = {
      root: 6,
      nodes: [node(9, 1), node(6, 3, 8, 7), node(7, 4), node(8, 2, 9)],
    };
    for (const actual of [one, other])
      expect(compare("balanced-bst-from-sorted-v1", { values }, actual)).toBe(
        true,
      );
    const chain = {
      root: 0,
      nodes: [
        node(0, 1, null, 1),
        node(1, 2, null, 2),
        node(2, 3, null, 3),
        node(3, 4),
      ],
    };
    expect(compare("balanced-bst-from-sorted-v1", { values }, chain)).toBe(
      false,
    );
    expect(
      compare("balanced-bst-from-sorted-v1", { values: [1, 1, 2] }, original),
    ).toBe(false);
    expect(compare("balanced-bst-from-sorted-v1", { values: [] }, empty)).toBe(
      true,
    );
    const interior = {
      root: 0,
      nodes: [
        node(0, 4, 1, 4),
        node(1, 1, null, 2),
        node(2, 2, null, 3),
        node(3, 3),
        node(4, 6, 5, 6),
        node(5, 5),
        node(6, 7),
      ],
    };
    expect(
      compare(
        "balanced-bst-from-sorted-v1",
        { values: [1, 2, 3, 4, 5, 6, 7] },
        interior,
      ),
    ).toBe(false);
    const badGlobal = {
      root: 0,
      nodes: [node(0, 4, 1, 2), node(1, 2, null, 3), node(2, 6), node(3, 5)],
    };
    expect(
      compare(
        "balanced-bst-from-sorted-v1",
        { values: [2, 4, 5, 6] },
        badGlobal,
      ),
    ).toBe(false);
  });
  it("accepts deletion predecessor/successor shapes and insertion relabeling while preserving exactly the required values", () => {
    const before = {
      root: 0,
      nodes: [node(0, 3, 1, 3), node(1, 1, null, 2), node(2, 2), node(3, 4)],
    };
    const predecessor = {
      root: 5,
      nodes: [node(5, 2, 6, 7), node(6, 1), node(7, 4)],
    };
    const successor = {
      root: 5,
      nodes: [node(5, 4, 6), node(6, 1, null, 7), node(7, 2)],
    };
    for (const actual of [predecessor, successor])
      expect(compare("bst-delete-v1", { tree: before, key: 3 }, actual)).toBe(
        true,
      );
    expect(
      compare("bst-delete-v1", { tree: original, key: 8 }, relabeled),
    ).toBe(true);
    expect(compare("bst-delete-v1", { tree: original, key: 2 }, original)).toBe(
      false,
    );
    expect(
      compare(
        "bst-delete-v1",
        { tree: { root: 0, nodes: [node(0, 1)] }, key: 1 },
        empty,
      ),
    ).toBe(true);
    expect(
      compare(
        "bst-insert-v1",
        { tree: empty, value: 2 },
        { root: 9, nodes: [node(9, 2)] },
      ),
    ).toBe(true);
    expect(compare("bst-insert-v1", { tree: original, value: 4 }, before)).toBe(
      true,
    );
    expect(
      compare("bst-insert-v1", { tree: original, value: 2 }, original),
    ).toBe(false);
    expect(
      compare("bst-insert-v1", { tree: original, value: 4 }, relabeled),
    ).toBe(false);
  });
  it("compares shape and values independently of IDs, but retained-ID policies enforce exact relinking", () => {
    expect(compare("binary-tree-equivalent-v1", {}, relabeled)).toBe(true);
    expect(
      compare(
        "binary-tree-equivalent-v1",
        {},
        {
          ...relabeled,
          nodes: relabeled.nodes.map((n) =>
            n.id === 9 ? { ...n, left: 7, right: 8 } : n,
          ),
        },
      ),
    ).toBe(false);
    expect(compare("binary-tree-equivalent-v1", {}, empty, empty)).toBe(true);
    expect(
      compare(
        "binary-tree-preserved-ids-v1",
        {},
        { ...original, nodes: [...original.nodes].reverse() },
      ),
    ).toBe(true);
    expect(compare("binary-tree-preserved-ids-v1", {}, relabeled)).toBe(false);
  });
  it("checks any one representative per repeated structural group rather than just repeated values", () => {
    const tree = {
      root: 0,
      nodes: [
        node(0, 0, 1, 3),
        node(1, 2, 2),
        node(2, 4),
        node(3, 2, 4),
        node(4, 4),
      ],
    };
    for (const actual of [
      [1, 2],
      [4, 3],
      [2, 3],
    ])
      expect(compare("duplicate-subtree-roots-v1", { tree }, actual)).toBe(
        true,
      );
    for (const actual of [
      [],
      [1],
      [1, 3],
      [1, 2, 4],
      [0, 2],
      [1, 99],
      [1, 2, 2],
    ])
      expect(compare("duplicate-subtree-roots-v1", { tree }, actual)).toBe(
        false,
      );
    const unequal = {
      root: 0,
      nodes: [node(0, 1, 1, 2), node(1, 2), node(2, 2, 3), node(3, 3)],
    };
    expect(compare("duplicate-subtree-roots-v1", { tree: unequal }, [])).toBe(
      true,
    );
    expect(compare("duplicate-subtree-roots-v1", { tree: empty }, [])).toBe(
      true,
    );
  });
  it("accepts forest order changes while rejecting duplicate,missing and extra encodings", () => {
    const expected = ["1,#,2,#,#", "2,1,#,#,#"];
    expect(
      compare(
        "tree-encoding-set-v1",
        { n: 2 },
        [...expected].reverse(),
        expected,
      ),
    ).toBe(true);
    for (const actual of [
      [expected[0], expected[0]],
      [expected[0]],
      [...expected, "#"],
      [expected[0], "bad"],
    ])
      expect(compare("tree-encoding-set-v1", { n: 2 }, actual, expected)).toBe(
        false,
      );
    expect(compare("tree-encoding-set-v1", {}, [], [])).toBe(true);
    expect(compare("tree-encoding-set-v1", {}, ["#"], ["#"])).toBe(true);
  });
  it("handles maximum-depth1000 chains iteratively without relaxing output size limits", () => {
    const tree = {
      root: 0,
      nodes: Array.from({ length: 1000 }, (_, id) =>
        node(id, id, null, id === 999 ? null : id + 1),
      ),
    };
    expect(validateFlatTree(tree)?.nodes.size).toBe(1000);
    expect(
      compare(
        "binary-tree-equivalent-v1",
        {},
        { ...tree, nodes: [...tree.nodes].reverse() },
        tree,
      ),
    ).toBe(true);
    expect(compare("bst-delete-v1", { tree, key: -1 }, tree)).toBe(true);
    expect(compare("bst-insert-v1", { tree, value: 1000 }, tree)).toBe(false);
    expect(
      compare(
        "binary-tree-equivalent-v1",
        {},
        { root: 0, nodes: [...tree.nodes, node(1000, 1000)] },
        tree,
      ),
    ).toBe(false);
  });
  it("binds every alternative policy and comparison revision into the private suite digest", () => {
    const bank = {
      format: "dsa-json-bank-v1" as const,
      problemRevision: "tree-synthetic-v1",
      comparison: "binary-tree-equivalent-v1" as const,
      comparisonRevision: JSON_COMPARISON_REVISION,
      cases: [{ caseId: "case-0000", input: {}, expected: original }],
    };
    expect(fixtureBankDigest(bank)).not.toBe(
      fixtureBankDigest({
        ...bank,
        comparison: "binary-tree-preserved-ids-v1",
      }),
    );
    expect(() =>
      fixtureBankDigest({ ...bank, comparisonRevision: "json-comparison-v1" }),
    ).toThrow();
  });
});
