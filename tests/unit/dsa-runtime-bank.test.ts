import { describe,it,expect } from "vitest";
import { encodeDsaRuntimeBank,decodeDsaRuntimeBank } from "../../functions/src/dsa-runtime-bank";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
const bank={format:"dsa-json-bank-v1",problemRevision:"dsa-001-v1",comparison:"exact-json-v1",
  cases:[{caseId:"case-0000",input:{matrix:[[1,2],[3,4]]},expected:[[1,3],[2,4]]}]};
describe("private Firestore bank encoding; pure data only",()=>{
  it("round-trips nested JSON arrays using only scalar record fields and exact suite binding",()=>{
    const record=encodeDsaRuntimeBank(bank);
    expect(Object.values(record).every(value=>typeof value==="string")).toBe(true);
    expect(decodeDsaRuntimeBank(record,fixtureBankDigest(bank))).toEqual(bank);
  });
  it("rejects changed serialized expectations or wrong suite identity",()=>{
    const record=encodeDsaRuntimeBank(bank);
    expect(()=>decodeDsaRuntimeBank({...record,bankJson:record.bankJson.replace('[[1,3],[2,4]]','[[0]]')},fixtureBankDigest(bank)))
      .toThrow("INVALID_RUNTIME_BANK_BYTES");
    expect(()=>decodeDsaRuntimeBank(record,'f'.repeat(64))).toThrow("INVALID_RUNNER_SCHEDULE");
  });
});
