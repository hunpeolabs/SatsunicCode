import {
  canonicalJson,
  canonicalInputJson,
  fixtureBankDigest,
  matchesJsonFixture,
  type JsonFixtureBank,
} from "../../../functions/src/execution/json-grader";
import type { AlgorithmProblem } from "../../original/dsa/schema";
import { seededAuthorRandom, type AuthorKit } from "./author-kit";

/** Offline author-owned computation only; this is not a qualification or learner execution. */
export function buildAuthorFixtureBank(
  problem: AlgorithmProblem,
  kit: AuthorKit,
  seed: number,
  sampleCount = 32,
) {
  if (
    problem.slug !== kit.slug ||
    !Number.isSafeInteger(seed) ||
    !Number.isSafeInteger(sampleCount) ||
    sampleCount < 1 ||
    sampleCount > 200
  )
    throw Error("INVALID_AUTHOR_BANK_REQUEST");
  const random = seededAuthorRandom(seed),
    seen = new Set<string>();
  let detectedWrong = false;
  const bank: JsonFixtureBank = {
    format: "dsa-json-bank-v1",
    problemRevision: problem.revision,
    comparison: problem.comparison,
    cases: [],
  };
  for (const input of [
    ...problem.examples.map((e) => e.input),
    kit.maximumCase,
    ...Array.from({ length: sampleCount }, () => kit.random(random)),
  ]) {
    const parsed = kit.schema.parse(input),
      canonical = canonicalInputJson(parsed);
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    const reference = kit.reference(parsed),
      oracle = kit.oracle(parsed);
    canonicalJson(reference);
    canonicalJson(oracle);
    if (
      !matchesJsonFixture(problem.comparison, parsed, oracle, reference) ||
      !matchesJsonFixture(problem.comparison, parsed, oracle, oracle)
    )
      throw Error("AUTHOR_ORACLE_DISAGREEMENT");
    if (
      !matchesJsonFixture(problem.comparison, parsed, oracle, kit.wrong(parsed))
    )
      detectedWrong = true;
    bank.cases.push({
      caseId: "case-" + String(bank.cases.length).padStart(4, "0"),
      input: JSON.parse(canonical),
      expected: JSON.parse(canonicalJson(oracle)),
    });
  }
  if (!detectedWrong) throw Error("AUTHOR_WRONG_MODEL_UNDETECTED");
  return {
    stage: "UNQUALIFIED_AUTHOR_DRAFT" as const,
    bank,
    digest: fixtureBankDigest(bank),
  };
}
