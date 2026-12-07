import { describe, expect, it } from "vitest";
import { dsaGraph, topicLabels } from "../../packages/domain/src/dsa-catalog";
import { learningRoadmaps, roadmapSources } from "../../packages/domain/src/learning-roadmaps";
import { roadmapEdge } from "../../apps/web/src/components/roadmap-geometry";

const tracks = learningRoadmaps.filter(track => track.slug !== "dsa");
const legacyIds: Record<string, string[]> = {
  "ai-engineer": ["python", "data", "software", "machine-learning", "deep-learning", "serving", "evaluation", "llm", "mlops"],
  cybersecurity: ["foundations", "networks", "operating-systems", "application-security", "cryptography", "hardening", "threat-modeling", "detection", "incident-response"],
  "system-design": ["requirements", "apis", "data-models", "scaling", "messaging", "databases", "caching", "reliability", "distributed-data"],
};

describe.each(tracks)("$slug roadmap", track => {
  it("has a connected acyclic learning path with valid prerequisites and a reachable capstone", () => {
    const visited = new Set<string>();
    expect(track.topics.filter(node => !node.parents.length)).toHaveLength(1);
    for (const node of track.topics) {
      expect(visited.has(node.id), `duplicate ${node.id}`).toBe(false);
      expect(new Set(node.parents).size).toBe(node.parents.length);
      for (const parentId of node.parents) {
        expect(visited.has(parentId), `orphan/cycle ${parentId} -> ${node.id}`).toBe(true);
        expect(track.topics.find(parent => parent.id === parentId)!.y).toBeLessThan(node.y);
      }
      visited.add(node.id);
    }
    const capstoneAncestors = new Set<string>();
    const visit = (id: string) => {
      if (capstoneAncestors.has(id)) return;
      capstoneAncestors.add(id);
      track.topics.find(node => node.id === id)!.parents.forEach(visit);
    };
    visit("capstone");
    expect(capstoneAncestors.size).toBe(track.topics.length);
    for (const id of legacyIds[track.slug]!) expect(visited.has(id)).toBe(true);
  });

  it("provides bilingual learning scope, practice and primary-source reading for every topic", () => {
    expect(track.reviewedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(track.topics).toHaveLength(20);
    for (const node of track.topics) {
      for (const locale of ["en", "vi"] as const) {
        expect(node.title[locale].trim().length).toBeGreaterThan(2);
        expect(node.focus[locale].trim().length).toBeGreaterThan(30);
        expect(node.practice?.[locale].trim().length).toBeGreaterThan(20);
      }
      expect(node.sources?.length).toBeGreaterThan(0);
      for (const id of node.sources!) {
        const source = roadmapSources[id];
        expect(source).toBeDefined();
        expect(new URL(source.url).protocol).toBe("https:");
      }
    }
  });

  it("fits DSA-size boxes and curves without crossing unrelated boxes", () => {
    for (const node of track.topics) {
      expect(node.x).toBeGreaterThanOrEqual(60);
      expect(node.x + 160).toBeLessThanOrEqual(1060);
      expect(node.y).toBeGreaterThanOrEqual(0);
      expect(node.y + 58).toBeLessThanOrEqual(1100);
      for (const other of track.topics.filter(other => other !== node)) {
        expect(node.x + 160 <= other.x || other.x + 160 <= node.x || node.y + 58 <= other.y || other.y + 58 <= node.y).toBe(true);
      }
      for (const parentId of node.parents) {
        const parent = track.topics.find(node => node.id === parentId)!;
        const [x0, y0, x1, y1, x2, y2, x3, y3] = roadmapEdge(parent, node).match(/-?\d+(?:\.\d+)?/g)!.map(Number) as [number, number, number, number, number, number, number, number];
        for (let step = 1; step < 100; step++) {
          const t = step / 100, s = 1 - t;
          const x = s ** 3 * x0 + 3 * s ** 2 * t * x1 + 3 * s * t ** 2 * x2 + t ** 3 * x3;
          const y = s ** 3 * y0 + 3 * s ** 2 * t * y1 + 3 * s * t ** 2 * y2 + t ** 3 * y3;
          for (const other of track.topics.filter(other => other !== node && other !== parent)) {
            expect(x > other.x && x < other.x + 160 && y > other.y && y < other.y + 58,
              `${parent.id} -> ${node.id} crosses ${other.id}`).toBe(false);
          }
        }
      }
    }
  });
});

it("builds AI application exercises on the model and retrieval foundations they use", () => {
  const ai = learningRoadmaps.find(track => track.slug === "ai-engineer")!;
  const foundations = (id: string): string[] => ai.topics.find(node => node.id === id)!.parents
    .flatMap(parent => [parent, ...foundations(parent)]);
  expect(foundations("rag")).toEqual(expect.arrayContaining(["embeddings", "model-apis"]));
  expect(foundations("agents")).toEqual(expect.arrayContaining(["model-apis", "rag", "tools"]));
  expect(foundations("safety")).toEqual(expect.arrayContaining(["evaluation", "rag"]));
});

it("preserves the DSA catalog and its original cubic connector geometry", () => {
  const dsa = learningRoadmaps.find(track => track.slug === "dsa")!;
  expect(dsa.topics.map(node => ({ topic: node.id, x: node.x, y: node.y, parents: node.parents }))).toEqual(dsaGraph);
  for (const node of dsa.topics) expect(node.title).toEqual(topicLabels[node.id]);
  expect(roadmapEdge({ x: 430, y: 40 }, { x: 335, y: 150 })).toBe("M510 98 C510 140,415 110,415 150");
});
