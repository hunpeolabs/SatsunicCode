import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { runnerInputProjection } from "./execution/json-grader";
import { nativeInputProjection } from "./execution/native-grader";
const recordSchema=z.object({format:z.literal("feedcode-runtime-fixture-bank-v1"),bankJson:z.string(),
  bankJsonSha256:z.string().regex(/^[a-f0-9]{64}$/)}).strict();
const sha=(raw:string)=>createHash("sha256").update(raw).digest("hex");
function project(bank:unknown){
  const type=z.object({format:z.string()}).passthrough().parse(bank).format;
  return type==="dsa-native-bank-v1"?nativeInputProjection(bank):runnerInputProjection(bank);
}
/** Firestore does not store nested JSON arrays as nested array field values.
 * Keep an exact bounded JSON string plus its byte hash; compare suite digest
 * separately against the owning attempt. Expectations stay server-only. */
export function encodeDsaRuntimeBank(bank:unknown){
  project(bank);const bankJson=JSON.stringify(bank);
  if(Buffer.byteLength(bankJson)>900000)throw Error("RUNTIME_BANK_DOCUMENT_LIMIT");
  return recordSchema.parse({format:"feedcode-runtime-fixture-bank-v1",bankJson,bankJsonSha256:sha(bankJson)});
}
export function decodeDsaRuntimeBank(raw:unknown,expectedSuiteDigest:string){
  const record=recordSchema.parse(raw);
  if(Buffer.byteLength(record.bankJson)>900000||sha(record.bankJson)!==record.bankJsonSha256)throw Error("INVALID_RUNTIME_BANK_BYTES");
  const bank:unknown=JSON.parse(record.bankJson);
  if(project(bank).suiteDigest!==expectedSuiteDigest)throw Error("INVALID_RUNNER_SCHEDULE");
  return bank;
}
