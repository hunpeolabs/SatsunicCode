import {
  builderCheckedAt,
  builderSources,
  builderStages,
  builderVersion,
} from "../../../packages/domain/src/ai-builder-catalog";
import type { CurriculumInput } from "../../../packages/domain/src/studio-curriculum";
import { builderPilot, builderWorkshops } from "./pilot";
/** Assemble the same merged lessons consumed by learners. No second content copy. */
export const bundledCurriculum: CurriculumInput = {
  schemaVersion: 1,
  sourceVersion: builderVersion,
  checkedAt: builderCheckedAt,
  sources: builderSources,
  stages: builderStages.map((stage) => ({
    ...stage,
    pilot: builderPilot[stage.id]!,
    workshops: builderWorkshops.filter((w) => w.nodeId === stage.id),
  })),
};
