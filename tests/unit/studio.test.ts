import { describe, expect, it } from "vitest";
import {
  blankStudioInput,
  dependencyIds,
  publicationKey,
  studioGrant,
  studioInput,
  validatePublication,
} from "../../packages/domain/src/studio";
const lesson = () => ({
  ...blankStudioInput("lesson"),
  title: "Bài học",
  body: "Nội dung",
  outcome: "Hiểu thuật toán",
  rights: "Nguyên bản",
});
describe("Studio authoring contract", () => {
  it("allows incomplete drafts but requires publication fields", () => {
    expect(studioInput.safeParse(blankStudioInput("lesson")).success).toBe(
      true,
    );
    expect(
      validatePublication(blankStudioInput("lesson")).map((x) => x.field),
    ).toEqual(["title", "body", "rights", "outcome"]);
    expect(validatePublication(lesson())).toEqual([]);
  });
  it("rejects authority injection and private evaluator fields", () => {
    for (const field of [
      "hiddenTests",
      "referenceSolution",
      "approvedBy",
      "ownerUid",
      "status",
    ])
      expect(
        studioInput.safeParse({ ...lesson(), [field]: "injected" }).success,
      ).toBe(false);
    expect(
      studioInput.safeParse({ ...lesson(), slug: "../secret" }).success,
    ).toBe(false);
    expect(
      studioInput.safeParse({ ...lesson(), body: "a".repeat(60001) }).success,
    ).toBe(false);
  });
  it("requires public examples, constraints and starter language for problems", () => {
    const problem = { ...lesson(), kind: "challenge" as const };
    expect(validatePublication(problem).map((x) => x.field)).toEqual([
      "examples",
      "constraints",
      "starters",
    ]);
    expect(
      validatePublication({
        ...problem,
        examples: [{ input: "[1]", output: "1", explanation: "" }],
        constraints: "n >= 1",
        starters: [{ language: "python", source: "" }],
      }),
    ).toEqual([]);
    expect(
      studioInput.safeParse({
        ...problem,
        starters: [
          { language: "python", source: "" },
          { language: "python", source: "" },
        ],
      }).success,
    ).toBe(false);
  });
  it("validates missing links, cycles and unique roadmap node keys", () => {
    const roadmap = {
      ...lesson(),
      kind: "roadmap" as const,
      nodes: [
        {
          id: "a",
          title: "A",
          outcome: "A outcome",
          optional: false,
          prerequisites: ["b"],
          contentIds: ["lesson-id"],
        },
        {
          id: "b",
          title: "B",
          outcome: "B outcome",
          optional: false,
          prerequisites: ["a"],
          contentIds: ["lesson-id"],
        },
      ],
    };
    expect(
      validatePublication(roadmap).some((i) => i.message.includes("vòng")),
    ).toBe(true);
    roadmap.nodes[1]!.prerequisites = [];
    expect(validatePublication(roadmap)).toEqual([]);
    roadmap.nodes[0]!.prerequisites = ["missing"];
    expect(
      validatePublication(roadmap).some((i) =>
        i.message.includes("không tồn tại"),
      ),
    ).toBe(true);
    roadmap.nodes[1]!.id = "a";
    expect(
      validatePublication(roadmap).some((i) => i.message.includes("mã riêng")),
    ).toBe(true);
  });
  it("deduplicates dependencies and separates kind/locale public keys", () => {
    const input = { ...lesson(), relatedIds: ["one", "one", "two"] };
    expect(dependencyIds(input)).toEqual(["one", "two"]);
    expect(publicationKey(input)).not.toBe(
      publicationKey({ ...input, locale: "en" }),
    );
    expect(publicationKey(input)).not.toBe(
      publicationKey({ ...input, kind: "challenge" }),
    );
  });
  it("requires bounded, expiring scoped grants", () => {
    expect(
      studioGrant.safeParse({
        active: true,
        roles: ["owner"],
        tracks: ["*"],
        expiresAtMs: Date.now() + 1000,
      }).success,
    ).toBe(false);
    expect(
      studioGrant.safeParse({
        active: true,
        roles: ["editor"],
        tracks: [],
        expiresAtMs: Date.now() + 1000,
      }).success,
    ).toBe(false);
  });
});
it("shares the 10-per-node and 20-total link limits before review", () => {
  const input = blankStudioInput("roadmap");
  const node = {
    id: "first",
    title: "First",
    outcome: "Learn",
    prerequisites: [],
    optional: false,
    contentIds: Array.from({ length: 10 }, (_, i) => `linked-${i}`),
  };
  expect(studioInput.safeParse({ ...input, nodes: [node] }).success).toBe(true);
  expect(
    studioInput.safeParse({
      ...input,
      nodes: [{ ...node, contentIds: [...node.contentIds, "extra"] }],
    }).success,
  ).toBe(false);
  const twenty = {
    ...input,
    relatedIds: Array.from({ length: 20 }, (_, i) => `linked-${i}`),
  };
  expect(studioInput.safeParse(twenty).success).toBe(true);
  const twentyOne = { ...twenty, nodes: [{ ...node, contentIds: ["extra"] }] };
  expect(studioInput.safeParse(twentyOne).success).toBe(false);
  expect(
    validatePublication(twentyOne).some(
      (issue) => issue.field === "relatedIds",
    ),
  ).toBe(true);
});
