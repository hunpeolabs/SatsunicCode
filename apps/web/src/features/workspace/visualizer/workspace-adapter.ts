import type { DsaPublicArtifact } from "../../../../../../packages/contracts/src/dsa-public";
export type Selection = {
  entry: string;
  input: unknown;
  inputId: string;
  problem: string;
  unavailable?: string;
};
export function authoredSelection(
  input: unknown,
  problem: string,
  valid: boolean,
): Selection {
  return {
    entry: "containsDuplicate",
    input,
    inputId: JSON.stringify(input),
    problem,
    ...(!valid
      ? { unavailable: "This problem needs a valid authored test input." }
      : {}),
  };
}
export function publishedSelection(
  artifact: DsaPublicArtifact,
  ordinal: number,
): Selection {
  if (artifact.interface !== "json-solve-v1")
    return {
      entry: "",
      input: null,
      inputId: "",
      problem: artifact.revision,
      unavailable:
        "Native JavaScript harnesses are not supported by this visualizer yet.",
    };
  const example = artifact.examples[ordinal];
  return {
    entry: "solve",
    input: example?.input ?? null,
    inputId: JSON.stringify([ordinal, example?.input]),
    problem: artifact.revision,
    ...(!example ? { unavailable: "Choose a valid public test case." } : {}),
  };
}
