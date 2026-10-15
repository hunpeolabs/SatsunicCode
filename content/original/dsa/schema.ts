import metadata from "../../reference/neetcode-catalog.json";
import { currentPublicRevisions as stableIds } from "./public-revisions";
import type { Text } from "../../../packages/domain/src/catalog";
import type { JsonComparisonPolicy } from "../../../packages/domain/src/execution-comparison";

export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };
export type AlgorithmProblem = {
  slug: string;
  revision: string;
  title: Text;
  topic: string;
  difficulty: string;
  interface: "json-solve-v1";
  comparison: JsonComparisonPolicy;
  statement: Text;
  constraints: Text;
  examples: { input: Json; output: Json }[];
  hints: Text[];
  solution: Text;
  starters: Record<"python" | "javascript" | "typescript" | "java", string>;
  authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED";
  gradingAvailable: false;
};
export const text = (en: string, vi: string): Text => ({ en, vi });

// Shared IO syntax only. Every task supplies its own actual contract/examples/oracles.
// Callback/Promise/class/generator exercises must use their own JS harness, never this interface.
const starters = {
  python:
    "def solve(data):\n    # Return the JSON result described in the problem.\n    raise NotImplementedError\n",
  javascript:
    "export function solve(data) {\n  // Return the JSON result described in the problem.\n  throw new Error('Implement solve');\n}\n",
  typescript:
    "type Json = null | boolean | number | string | Json[] | { [key: string]: Json };\nexport function solve(data: Json): Json {\n  // Return the JSON result described in the problem.\n  throw new Error('Implement solve');\n}\n",
  java: "import java.util.*;\nclass Solution {\n    public static Object solve(Object data) {\n        // JSON objects: LinkedHashMap<String,Object>; arrays: ArrayList<Object>.\n        // JSON integers: Long; fractional numbers: Double.\n        // Read integers with Number.longValue(); fractions with Number.doubleValue().\n        // Return the JSON result described in the problem.\n        throw new UnsupportedOperationException();\n    }\n}\n",
};
export function algorithmProblem(
  slug: string,
  viTitle: string,
  statement: Text,
  constraints: Text,
  examples: AlgorithmProblem["examples"],
  hint: Text,
  solution: Text,
  comparison: JsonComparisonPolicy = "exact-json-v1",
): AlgorithmProblem {
  const index = metadata.findIndex((p) => p.slug === slug);
  const identity = metadata[index];
  const revision = Object.hasOwn(stableIds, slug)
    ? stableIds[slug as keyof typeof stableIds]
    : undefined;
  if (
    !identity ||
    !revision ||
    identity.topic === "JavaScript" ||
    examples.length < 3 ||
    [
      viTitle,
      statement.en,
      statement.vi,
      constraints.en,
      constraints.vi,
      hint.en,
      hint.vi,
      solution.en,
      solution.vi,
    ].some((value) => !value.trim())
  )
    throw Error("INCOMPLETE_AUTHORED_PROBLEM");
  return {
    slug,
    revision,
    title: text(identity.title, viTitle),
    topic: identity.topic,
    difficulty: identity.difficulty,
    interface: "json-solve-v1",
    comparison,
    statement,
    constraints,
    examples,
    hints: [hint],
    solution,
    starters: { ...starters },
    authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED",
    gradingAvailable: false,
  };
}
