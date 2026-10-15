/** Fixed owned public definitions only; never imports candidate code or private banks. */
import { writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { describe, it, expect } from "vitest";
import { registeredPublicAlgorithmBatches, registeredPublicSemanticBatch } from "../../content/original/dsa/generate-public-index";
import { historicalPublicRegistrations } from "../../content/original/dsa/public-revisions";
import current from "../../content/original/dsa/public-index.generated.json";
import archive from "../../content/original/dsa/public-archive.generated.json";
import { parseDsaDraftIndex, parseDsaPublicArchiveIndex, parseDsaPublicArtifact, artifactHashInput,
  canonicalPublicJson, bindingOf } from "../../packages/contracts/src/dsa-public";

describe("source-owned server public artifact generation", () => {
  it("covers450current and exact historical bindings with public-only validated bytes", () => {
    const index = parseDsaDraftIndex(current), old = parseDsaPublicArchiveIndex(archive);
    const artifacts = [...registeredPublicAlgorithmBatches.flatMap(batch => batch.artifacts),
      ...registeredPublicSemanticBatch.artifacts,
      ...historicalPublicRegistrations.map(row => JSON.parse(readFileSync(`content/original/dsa/${row.sourceFile}`, "utf8")))].map(parseDsaPublicArtifact);
    const byRevision = new Map(artifacts.map(artifact => [artifact.revision, artifact]));
    expect(index.entries).toHaveLength(450);
    expect(byRevision.size).toBe(450 + old.entries.length);
    for (const entry of [...index.entries, ...old.entries]) {
      const artifact = byRevision.get(entry.revision);
      expect(artifact).toBeDefined();
      expect(artifact!.slug).toBe(entry.slug);
      expect(artifact!.interface).toBe(entry.interface);
      expect(createHash("sha256").update(artifactHashInput(artifact!)).digest("hex")).toBe(entry.publicArtifactHash);
      expect(canonicalPublicJson(artifact!.title)).toBe(canonicalPublicJson(entry.title));
      expect(bindingOf(entry).hashFormat).toBe("dsa-public-artifact-v1");
    }
    if (process.env.DSA_SERVER_PUBLIC_GENERATE === "1") writeFileSync("functions/src/execution/public-artifacts.generated.json",
      JSON.stringify({ format: "dsa-server-public-artifacts-v1", artifacts }, null, 2) + "\n");
  });
});
