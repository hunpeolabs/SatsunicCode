import { describe, expect, it } from "vitest";
import { fixtureBankDigest, gradeCompletedJson, type JsonFixtureBank } from "../../functions/src/execution/json-grader";
import { budgetDispatchId } from "../../functions/src/execution/budget";
import { createHash } from "node:crypto";
import { executionBindingSchema } from "../../packages/contracts/src/execution";
import type { ExecutionJob } from "../../packages/domain/src/execution-job";
import { JSON_COMPARISON_REVISION, type JsonComparisonPolicy } from "../../packages/domain/src/execution-comparison";
const scenarios: { policy: JsonComparisonPolicy; input: unknown; expected: unknown; alternate: unknown; wrong: unknown }[] = [
  { policy:"topological-order-v1",input:{numCourses:3,prerequisites:[[2,0],[2,1]]},expected:[0,1,2],alternate:[1,0,2],wrong:[2,0,1] },
  { policy:"alien-alphabet-order-v1",input:{words:["ab","ac"]},expected:"abc",alternate:"bac",wrong:"cba" },
  { policy:"closest-point-indices-v1",input:{points:[[1,0],[0,1],[3,0]],k:1},expected:[0],alternate:[1],wrong:[2] },
  { policy:"reorganized-string-v1",input:{text:"aabb"},expected:"abab",alternate:"baba",wrong:"aabb" },
  { policy:"longest-happy-string-v1",input:{a:2,b:2,c:0},expected:"aabb",alternate:"bbaa",wrong:"aaa" },
  { policy:"missing-binary-string-v1",input:{words:["00","11"]},expected:"01",alternate:"10",wrong:"00" },
  { policy:"longest-palindrome-substring-v1",input:{text:"babad"},expected:"bab",alternate:"aba",wrong:"bad" },
  { policy:"gas-station-start-v1",input:{gas:[1,1],cost:[1,1]},expected:0,alternate:1,wrong:-1 },
  { policy:"missing-dice-rolls-v1",input:{rolls:[3],mean:3,missing:2},expected:[1,5],alternate:[2,4],wrong:[1,4] },
  { policy:"json-result-set-v1",input:{},expected:[[1],[2]],alternate:[[2],[1]],wrong:[[1],[1]] },
  { policy:"word-search-set-v1",input:{},expected:["a","b"],alternate:["b","a"],wrong:["b","b"] },
];
describe("Dormant v3 alternatives with synthetic completed receipts only", () => {
  for (const scenario of scenarios) it(scenario.policy + " accepts alternatives, rejects wrong answers and refuses stale qualification", () => {
    const bank: JsonFixtureBank = { format:"dsa-json-bank-v1",problemRevision:"synthetic-alternative-v1",comparison:scenario.policy,comparisonRevision:JSON_COMPARISON_REVISION,cases:[{caseId:"case-0000",input:scenario.input,expected:scenario.expected}] };
    const suite = fixtureBankDigest(bank), runtime="javascript-synthetic-v3";
    // Internal grader fixture only: live admission intentionally does not admit draft revisions.
    const hash = (value: string) => createHash("sha256").update(value).digest("hex");
    const binding = executionBindingSchema.parse({
      sourceHash: hash("synthetic source; never executed"),
      problemRevision: bank.problemRevision,
      testRevision: "sha256-" + suite,
      runtimeRevision: runtime,
    });
    const job: ExecutionJob = {
      ownerUid: "syntheticOwner",
      requestId: "96b31db6-a596-4f25-91fd-963e654c1200",
      payloadHash: hash(JSON.stringify(["syntheticOwner", "submit", "javascript", binding.sourceHash, binding.problemRevision, binding.testRevision, binding.runtimeRevision, null])),
      binding, mode: "submit", language: "javascript", state: "RUNNING",
      revision: 0, quotaDay: "2026-10-13",
      createdAtMs: 1791864000000, changedAtMs: 1791864000000,
    };
    const dispatch=budgetDispatchId(job),authority={qualifiedSuiteDigests:[suite],qualifiedRuntimeImages:{[runtime]:"im-synthetic-only"}};
    const receipt={dispatchId:dispatch,providerReceiptId:"sb-synthetic-only",imageId:"im-synthetic-only",binding:{...job.binding},state:"COMPLETED"};
    const output=(value:unknown)=>[{caseId:"case-0000",stdout:new TextEncoder().encode(JSON.stringify(value)),exitCode:0}];
    for(const [actual,verdict] of [[scenario.expected,"ACCEPTED"],[scenario.alternate,"ACCEPTED"],[scenario.wrong,"WRONG_ANSWER"]] as const) {
      const result=gradeCompletedJson(job,dispatch,authority,bank,receipt,output(actual));
      expect(result.kind==="GRADED" && result.evaluation.verdict).toBe(verdict);
    }
    const recovered=gradeCompletedJson({...job,state:"UNKNOWN"},dispatch,authority,bank,receipt,output(scenario.alternate));
    expect(recovered.kind==="GRADED" && recovered.evaluation.verdict).toBe("ACCEPTED");
    expect(gradeCompletedJson(job,dispatch,authority,{...bank,comparison:"exact-json-v1"},receipt,output(scenario.alternate))).toEqual({kind:"REJECTED",category:"UNQUALIFIED"});
    expect(gradeCompletedJson(job,dispatch,authority,{...bank,comparisonRevision:"json-comparison-v2"},receipt,output(scenario.alternate))).toEqual({kind:"REJECTED",category:"INVALID_SUITE"});
    expect(gradeCompletedJson(job,dispatch,authority,bank,{...receipt,state:"UNKNOWN"},output(scenario.alternate)).kind).toBe("REJECTED");
    expect(gradeCompletedJson(job,dispatch,authority,bank,{...receipt,binding:{...job.binding,sourceHash:"0".repeat(64)}},output(scenario.alternate)).kind).toBe("REJECTED");
  });
});
