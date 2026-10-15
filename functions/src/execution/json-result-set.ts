// Intended server-only helper. canonicalJson is the existing bounded trusted serializer.
export function matchesUnorderedJsonSet(
  policy: "json-result-set-v1" | "word-search-set-v1",
  expected: unknown,
  actual: unknown,
  canonicalJson: (value: unknown) => string,
): boolean {
  try {
    canonicalJson(expected);
    canonicalJson(actual);
    if (
      !Array.isArray(expected) ||
      !Array.isArray(actual) ||
      expected.length !== actual.length
    )
      return false;
    if (
      policy === "word-search-set-v1" &&
      (expected.some((v) => typeof v !== "string") ||
        actual.some((v) => typeof v !== "string"))
    )
      return false;
    const wanted = new Set(expected.map(canonicalJson)),
      received = new Set(actual.map(canonicalJson));
    return (
      wanted.size === expected.length &&
      received.size === actual.length &&
      [...received].every((value) => wanted.has(value))
    );
  } catch {
    return false;
  }
}
