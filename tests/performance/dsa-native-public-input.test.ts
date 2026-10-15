import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { it, expect } from "vitest";
import { prepareNativePublicInput } from "../../functions/src/execution/native-public-input";
import registry from "../../functions/src/execution/native-public-programs.json";

it("measures native public data projection only; never execution or Run/Submit latency", () => {
  const inputs = registry.programs.map(p => ({schemaVersion:"dsa-execution-v1",requestId:randomUUID(),mode:"run",
    problemRevision:p.binding.revision,hashFormat:p.binding.hashFormat,publicArtifactHash:p.binding.publicArtifactHash,
    interface:p.binding.interface,publicExampleOrdinal:p.ordinal,language:"javascript",source:"OWNED INERT DATA"}));
  for(const input of inputs) prepareNativePublicInput(input);
  const samples:number[]=[];
  for(let i=0;i<900;i++) {
    const start=performance.now();
    const result=prepareNativePublicInput(inputs[i%inputs.length]);
    samples.push(performance.now()-start);
    expect(result.byteLength).toBeGreaterThan(0);
  }
  samples.sort((a,b)=>a-b);
  const p50Ms=samples[Math.ceil(samples.length*.5)-1]!,p95Ms=samples[Math.ceil(samples.length*.95)-1]!;
  const paths=["functions/src/execution/native-public-input.ts","functions/src/execution/native-public-programs.json"];
  const report={measuredAt:new Date().toISOString(),metric:"native-public-input projection only",environment:"LOCAL_NODE",
    node:process.version,samples:samples.length,warmup:inputs.length,p50Ms,p95Ms,p50Seconds:p50Ms/1000,p95Seconds:p95Ms/1000,
    learnerExecution:false,providerQualification:"NOT_RUN",runSubmitEndToEnd:"NOT_MEASURED",
    hashes:Object.fromEntries(paths.map(p=>[p,createHash("sha256").update(readFileSync(p)).digest("hex")]))};
  writeFileSync("docs/evidence/vercel-firebase-dsa-release-v1/native-public-input-benchmark.json",JSON.stringify(report,null,2)+"\n");
});
