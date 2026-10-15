import { validAlgorithmAlternative } from "./execution-alternatives";
import { validTreeAlternative } from "./execution-tree";
// Versioned server-owned comparison rules. No learner-supplied predicates or expected data.
export const JSON_COMPARISON_REVISION = "json-comparison-v3";
export const JSON_COMPARISON_POLICIES = [
  "exact-json-v1",
  "wiggle-permutation-v1",
  "non-average-permutation-v1",
  "peak-index-v1",
  "balanced-bst-from-sorted-v1",
  "bst-delete-v1",
  "bst-insert-v1",
  "duplicate-subtree-roots-v1",
  "tree-encoding-set-v1",
  "binary-tree-equivalent-v1",
  "binary-tree-preserved-ids-v1",
  "topological-order-v1",
  "alien-alphabet-order-v1",
  "closest-point-indices-v1",
  "reorganized-string-v1",
  "longest-happy-string-v1",
  "missing-binary-string-v1",
  "longest-palindrome-substring-v1",
  "gas-station-start-v1",
  "missing-dice-rolls-v1",
  "json-result-set-v1",
  "word-search-set-v1",
] as const;
export type JsonComparisonPolicy = (typeof JSON_COMPARISON_POLICIES)[number];
export function validAlternativeJsonOutput(
  policy: Exclude<JsonComparisonPolicy, "exact-json-v1">,
  input: unknown,
  actual: unknown,
  expected?: unknown,
): boolean {
  switch (policy) {
    case "topological-order-v1":
    case "alien-alphabet-order-v1":
    case "closest-point-indices-v1":
    case "reorganized-string-v1":
    case "longest-happy-string-v1":
    case "missing-binary-string-v1":
    case "longest-palindrome-substring-v1":
    case "gas-station-start-v1":
    case "missing-dice-rolls-v1":
      return validAlgorithmAlternative(policy, input, actual);
    // Set equivalence uses the server-owned bounded canonical serializer.
    case "json-result-set-v1":
    case "word-search-set-v1":
      return false;
  }
  if (
    policy !== "wiggle-permutation-v1" &&
    policy !== "non-average-permutation-v1" &&
    policy !== "peak-index-v1"
  )
    return validTreeAlternative(policy, input, expected, actual);
  if (
    input === null ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    !Object.hasOwn(input, "values")
  )
    return false;
  const values = Reflect.get(input, "values");
  const validNumber = (v: unknown): v is number =>
    typeof v === "number" &&
    Number.isSafeInteger(v) &&
    v >= -1_000_000 &&
    v <= 1_000_000;
  const validArray = (value: unknown): value is number[] =>
    Array.isArray(value) &&
    value.length <= (policy === "peak-index-v1" ? 1024 : 1000) &&
    Object.keys(value).length === value.length &&
    Object.keys(value).every((key, i) => key === String(i)) &&
    value.every(validNumber);
  if (!validArray(values)) return false;
  if (policy === "peak-index-v1")
    return (
      values.length > 0 &&
      values.every((v, i) => i === 0 || v !== values[i - 1]) &&
      typeof actual === "number" &&
      Number.isInteger(actual) &&
      actual >= 0 &&
      actual < values.length &&
      (actual === 0 || values[actual]! > values[actual - 1]!) &&
      (actual === values.length - 1 || values[actual]! > values[actual + 1]!)
    );
  if (!validArray(actual) || actual.length !== values.length) return false;
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  for (const v of actual) {
    const count = counts.get(v) ?? 0;
    if (!count) return false;
    if (count === 1) counts.delete(v);
    else counts.set(v, count - 1);
  }
  if (counts.size) return false;
  if (policy === "wiggle-permutation-v1")
    return actual.every(
      (v, i) => i === 0 || (i % 2 ? v >= actual[i - 1]! : v <= actual[i - 1]!),
    );
  if (policy === "non-average-permutation-v1")
    return (
      new Set(values).size === values.length &&
      actual.every(
        (v, i) =>
          i === 0 ||
          i === actual.length - 1 ||
          2 * v !== actual[i - 1]! + actual[i + 1]!,
      )
    );
  return false;
}
