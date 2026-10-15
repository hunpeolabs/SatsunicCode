import { z } from "zod/v3";
import type { Json } from "../../original/dsa/schema";

// Author-owned pure references ONLY. Never import into web or call on learner source.
// Production grading will use reviewed immutable expected fixtures, not these executable oracles.
export type AuthorRandom = {
  int(min: number, max: number): number;
  word(length: number): string;
};
export type AuthorKit = {
  slug: string;
  schema: z.ZodTypeAny;
  reference(raw: unknown): Json;
  oracle(raw: unknown): Json;
  wrong(raw: unknown): Json;
  random(random: AuthorRandom): unknown;
  maximumCase: unknown;
};
export function authorKit<T>(
  slug: string,
  schema: z.ZodType<T>,
  reference: (value: NoInfer<T>) => Json,
  oracle: (value: NoInfer<T>) => Json,
  wrong: (value: NoInfer<T>) => Json,
  random: (random: AuthorRandom) => NoInfer<T>,
  maximumCase: NoInfer<T>,
): AuthorKit {
  function freeze(value: unknown): void {
    if (value !== null && typeof value === "object") {
      for (const child of Object.values(value)) freeze(child);
      Object.freeze(value);
    }
  }
  const invoke = (
    fn: (value: T) => Json,
    raw: unknown,
    requirePurity = true,
  ) => {
    const value = structuredClone(schema.parse(raw));
    if (requirePurity) freeze(value);
    return fn(value);
  };
  return {
    slug,
    schema,
    reference: (raw) => invoke(reference, raw),
    oracle: (raw) => invoke(oracle, raw),
    wrong: (raw) => invoke(wrong, raw, false),
    random,
    maximumCase,
  };
}
export function seededAuthorRandom(seed: number): AuthorRandom {
  let state = seed >>> 0;
  const int = (min: number, max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return min + Math.floor((state / 4294967296) * (max - min + 1));
  };
  return {
    int,
    word: (length) =>
      Array.from({ length }, () => String.fromCharCode(97 + int(0, 3))).join(
        "",
      ),
  };
}
