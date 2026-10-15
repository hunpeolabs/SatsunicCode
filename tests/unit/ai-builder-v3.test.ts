import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import {
  builderPilot,
  builderWorkshops,
} from "../../content/original/ai-builder/pilot";
import { builderStages } from "../../packages/domain/src/ai-builder-catalog";
import curriculum from "../../content/original/ai-builder/curriculum.json";
import research from "../../docs/research/ai-builder-claude-howto/matrix.json";
describe("AI Builder v3 research integration", () => {
  it("maps all 28 researched concepts into 42 concise lessons without extra nodes", () => {
    expect(builderStages).toHaveLength(14);
    expect(
      Object.values(builderPilot).reduce((n, p) => n + p.lessons.length, 0),
    ).toBe(42);
    expect(Object.keys(curriculum.lessons).sort()).toEqual(
      research.nodes.map((n) => n.id).sort(),
    );
    for (const node of research.nodes) {
      const p = builderPilot[node.id]!;
      expect(p.lessons.slice(1)).toEqual(
        curriculum.lessons[node.id as keyof typeof curriculum.lessons],
      );
    }
  });
  it("ships all nineteen workshop guides and 57 fully bilingual input/expected contracts", () => {
    expect(builderWorkshops.map((w) => w.id).sort()).toEqual(
      research.labs.map((w) => w.id).sort(),
    );
    expect(builderWorkshops.reduce((n, w) => n + w.cases.length, 0)).toBe(57);
    for (const w of builderWorkshops) {
      expect(builderStages.some((n) => n.id === w.nodeId)).toBe(true);
      const guide = readFileSync(
        "content/original/ai-builder/lab/" + w.guide,
        "utf8",
      );
      expect(guide).toContain("## Tiếng Việt");
      expect(guide).toContain("## English");
      expect(guide).toContain("NOT_RUN");
      for (const locale of ["vi", "en"] as const) {
        for (const field of [
          w.title,
          w.artifact,
          w.recovery,
          w.transfer,
          ...w.steps,
          ...w.rubric,
          ...w.cases.flatMap((c) => [c.input, c.expected]),
        ])
          expect(field[locale].trim().length).toBeGreaterThan(3);
      }
      if (w.command)
        expect(w.command).toMatch(
          /^node --test workshops\/tests\/[a-z]+\.test\.mjs$/,
        );
    }
  });
  it("distinguishes core starter, original tool harness, worked capstone and native observation", () => {
    expect(builderWorkshops.filter((w) => w.optional)).toHaveLength(5);
    for (const w of builderWorkshops) expect(w.providerObservation).toBe(false);
    const readme = readFileSync(
      "content/original/ai-builder/lab/capstone/README.md",
      "utf8",
    );
    for (let i = 1; i <= 8; i++) expect(readme).toContain("C01." + i);
    expect(readme).toContain("worked reference");
    expect(readme).toContain("NOT_RUN");
    for (const file of [
      "store.mjs",
      "server.mjs",
      "release.mjs",
      "health.mjs",
      "drills.mjs",
      "tests/api.test.mjs",
      "tests/store.test.mjs",
    ])
      expect(
        existsSync("content/original/ai-builder/lab/capstone/" + file),
      ).toBe(true);
  });
  it("preserves graph topology and optional branches", () => {
    expect(builderStages.map((n) => [n.id, n.parents, !!n.optional])).toEqual([
      ["foundations", [], false],
      ["idea", ["foundations"], false],
      ["setup", ["idea"], false],
      ["prompt", ["setup"], false],
      ["rules", ["prompt"], false],
      ["design", ["rules"], false],
      ["build", ["design"], false],
      ["security", ["build"], false],
      ["review", ["security"], false],
      ["quality", ["review"], false],
      ["release", ["quality"], false],
      ["operate", ["release"], false],
      ["tools", ["rules"], true],
      ["team", ["review"], true],
    ]);
  });
});
