import dsaMetadata from "../../../../content/reference/neetcode-catalog.json";
import {
  builderStages,
  builderVersion,
} from "../../../../packages/domain/src/ai-builder-catalog";
import { tracks, type Text } from "../../../../packages/domain/src/catalog";

export interface SourceRow {
  id: string;
  title: Text;
  type: "roadmap" | "stage" | "reference";
  detail: Text;
  path: string;
  external?: string;
}

export function currentStudioSources(allowedTracks: string[]): SourceRow[] {
  const allowed = (track: string) =>
    allowedTracks.includes("*") || allowedTracks.includes(track);
  return [
    ...tracks
      .filter((t) => allowed(t.slug))
      .map((t) => ({
        id: `roadmap-${t.slug}`,
        title: t.title,
        type: "roadmap" as const,
        detail: t.version
          ? { vi: `Phiên bản ${t.version}`, en: `Version ${t.version}` }
          : { vi: "Sắp có", en: "Coming soon" },
        path: `/roadmaps/${t.slug}`,
      })),
    ...(allowed("ai-engineer")
      ? builderStages.map((s) => ({
          id: s.id,
          title: s.title,
          type: "stage" as const,
          detail: {
            vi: `Chặng ${s.n} · ${builderVersion}`,
            en: `Stage ${s.n} · ${builderVersion}`,
          },
          path: `/projects?stage=${s.id}`,
        }))
      : []),
    ...(allowed("dsa")
      ? dsaMetadata.map((s) => ({
          id: s.slug,
          title: { vi: s.title, en: s.title },
          type: "reference" as const,
          detail: {
            vi: `${s.topic} · ${s.difficulty}`,
            en: `${s.topic} · ${s.difficulty}`,
          },
          path: `/practice/${s.slug}`,
          external: s.externalUrl,
        }))
      : []),
  ];
}
