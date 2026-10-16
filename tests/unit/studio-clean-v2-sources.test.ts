import { describe, expect, it } from "vitest";
import { currentStudioSources } from "../../apps/web/src/studio/current-sources";
import metadata from "../../content/reference/neetcode-catalog.json";
import {
  builderStages,
  builderVersion,
} from "../../packages/domain/src/ai-builder-catalog";
import {
  builderPilot,
  builderWorkshops,
} from "../../content/original/ai-builder/pilot";

describe("Studio current app sources", () => {
  it("reads the current DSA catalogue without making publication or grading claims", () => {
    const rows = currentStudioSources(["dsa"]);
    const references = rows.filter((row) => row.type === "reference");
    expect(references).toHaveLength(450);
    expect(references.map((row) => row.id)).toEqual(
      metadata.map((row) => row.slug),
    );
    expect(rows.some((row) => row.type === "stage")).toBe(false);
    expect(
      references.every((row) => !("published" in row) && !("qualified" in row)),
    ).toBe(true);
  });
  it("keeps restricted and missing track scopes separate from global access", () => {
    expect(currentStudioSources([])).toEqual([]);
    expect(currentStudioSources(["unknown"])).toEqual([]);
    const ai = currentStudioSources(["ai-engineer"]);
    expect(ai.some((row) => row.type === "reference")).toBe(false);
    expect(ai.filter((row) => row.type === "stage")).toHaveLength(14);
    expect(
      currentStudioSources(["*"]).filter((row) => row.type === "reference"),
    ).toHaveLength(metadata.length);
  });
  it("uses canonical stage identities, merged lesson content and current workshop coverage", () => {
    const stages = currentStudioSources(["ai-engineer"]).filter(
      (row) => row.type === "stage",
    );
    expect(stages.map((row) => row.id)).toEqual(
      builderStages.map((stage) => stage.id),
    );
    for (const stage of stages) {
      expect(stage.path).toBe(`/projects?stage=${stage.id}`);
      expect(stage.detail.en).toContain(builderVersion);
      expect(builderPilot[stage.id]?.lessons.length).toBeGreaterThan(0);
      expect(
        builderWorkshops.some((workshop) => workshop.nodeId === stage.id),
      ).toBe(true);
    }
    expect(builderWorkshops).toHaveLength(19);
  });
});
