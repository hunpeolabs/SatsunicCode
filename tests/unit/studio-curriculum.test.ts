import { describe, it, expect } from "vitest";
import { bundledCurriculum } from "../../content/original/ai-builder/cms";
import {
  builderPilot,
  builderTaskPrompt,
} from "../../content/original/ai-builder/pilot";
import {
  curriculumInput,
  curriculumCommand,
  curriculumPublication,
} from "../../packages/domain/src/studio-curriculum";
const copy = () => structuredClone(bundledCurriculum);
describe("C2 curriculum contract", () => {
  it("assembles the current merged lessons and all downloadable workshops", () => {
    const c = curriculumInput.parse(copy());
    expect(c.stages).toHaveLength(14);
    expect(c.stages.flatMap((s) => s.pilot.lessons)).toHaveLength(42);
    expect(c.stages.flatMap((s) => s.workshops)).toHaveLength(19);
    expect(c.stages[0]!.pilot.lessons).toEqual(
      builderPilot.foundations!.lessons,
    );
  });
  it.each(["id", "phase", "parents", "artifact"])(
    "rejects incompatible graph/lab %s",
    (key) => {
      const c = copy();
      Object.assign(c.stages[0]!, {
        [key]: key === "phase" ? 4 : key === "parents" ? ["team"] : "changed",
      });
      expect(curriculumInput.safeParse(c).success).toBe(false);
    },
  );
  it("rejects duplicate or foreign workshop references", () => {
    const c = copy();
    c.stages[0]!.workshops[0]!.nodeId = "tools";
    expect(curriculumInput.safeParse(c).success).toBe(false);
    c.stages[0]!.workshops[0]!.nodeId = "foundations";
    c.stages[0]!.workshops.push(c.stages[0]!.workshops[0]!);
    expect(curriculumInput.safeParse(c).success).toBe(false);
  });
  it.each([
    "javascript:alert(1)",
    "http://example.test",
    "https://user:password@example.test",
  ])("rejects unsafe reference %s", (url) => {
    const c = copy();
    Object.values(c.sources)[0]!.url = url;
    expect(curriculumInput.safeParse(c).success).toBe(false);
  });
  it("requires both languages, complete sources and valid dates", () => {
    const c = copy();
    c.stages[0]!.pilot.lessons[0]!.title.en = " ";
    expect(curriculumInput.safeParse(c).success).toBe(false);
    const d = copy();
    delete d.sources.C101;
    expect(curriculumInput.safeParse(d).success).toBe(false);
    const e = copy();
    e.checkedAt = "2026-02-30";
    expect(curriculumInput.safeParse(e).success).toBe(false);
  });
  it("bounds serialized UTF8 data below the Firestore document limit", () => {
    const c = copy();
    for (const s of c.stages)
      for (const l of s.pilot.lessons)
        l.body = Array.from({ length: 30 }, () => ({
          vi: "ễ".repeat(1000),
          en: "x".repeat(1000),
        }));
    expect(curriculumInput.safeParse(c).success).toBe(false);
  });
  it("validates action payloads and public metadata", () => {
    const base = {
      requestId: "fbc69222-6bd1-47a8-9a0d-333668455d4b",
      expectedRevision: 0,
    };
    expect(
      curriculumCommand.safeParse({ ...base, action: "save" }).success,
    ).toBe(false);
    expect(
      curriculumCommand.safeParse({ ...base, action: "return", reason: " " })
        .success,
    ).toBe(false);
    expect(
      curriculumCommand.safeParse({ ...base, action: "publish", input: copy() })
        .success,
    ).toBe(false);
    expect(
      curriculumPublication.safeParse({
        input: copy(),
        revision: 1,
        publishedAtMs: 1,
        authorUid: "private",
      }).success,
    ).toBe(false);
  });
  it("uses the published practice scope when composing prompts", () => {
    const c = copy(),
      s = c.stages[0]!;
    s.pilot.lab.edit = ["cms-scope.md"];
    expect(builderTaskPrompt(s, "codex", s.pilot.lab).en).toContain(
      "cms-scope.md",
    );
    expect(builderTaskPrompt(s, "codex").en).not.toContain("cms-scope.md");
  });
});
