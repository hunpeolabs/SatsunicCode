import { describe,it,expect } from "vitest";
import { advertisedTuples,prepareCase,compareCase,sha } from "../qualification/oci-correctness-driver";

// Synthetic frame encoder for pure comparator tests. These are NOT OCI evidence.
function envelope(inputDigest:string,values:unknown[]){
  const payloads=values.map(value=>Buffer.from(JSON.stringify(value))),frame=Buffer.alloc(16+values.length*8+payloads.reduce((n,p)=>n+p.length,0));
  frame.write("DSAJ0001");frame.writeUInt16BE(values.length,8);let offset=16;
  payloads.forEach((payload,index)=>{frame.writeUInt16BE(index,offset);frame.writeUInt32BE(payload.length,offset+4);payload.copy(frame,offset+8);offset+=8+payload.length;});
  return Buffer.from(`DSAB0001:${inputDigest}:${sha(frame)}:${frame.toString("base64")}\n`);
}
describe("owned OCI campaign preparation/comparison; no program execution",()=>{
  it("enumerates exactly the1740 advertised current language/interface tuples",()=>{
    expect(advertisedTuples).toHaveLength(1740);
    expect(new Set(advertisedTuples.map(row=>row.revision+":"+row.language)).size).toBe(1740);
  });
  it("prepares original JSON public input without private expected values or authority",async()=>{
    const tuple=advertisedTuples.find(row=>row.slug==="contains-duplicate"&&row.language==="python")!,
      prepared=await prepareCase(process.cwd(),tuple,"run",0,"wrong"),raw=JSON.parse(prepared.raw);
    expect(Object.keys(raw).sort()).toEqual(["format","inputs","language","source"]);
    expect(prepared.schedule).toEqual(["case-0000"]);
    expect(raw.inputs).toHaveLength(1);expect(raw.expected).toBeUndefined();
    const bank=prepared.bank as {cases:{expected:unknown}[]};
    // A wrong-labelled program returning the correct synthetic output must FAIL
    // the negative assertion; a label cannot turn arbitrary bytes into PASS.
    expect(compareCase(prepared,envelope(prepared.inputDigest,bank.cases.map(row=>row.expected)),undefined))
      .toEqual({passed:false,observed:"ACCEPTED"});
    expect(compareCase(prepared,envelope(prepared.inputDigest,[{__feedcode_owned_wrong__:true}]),undefined))
      .toEqual({passed:true,observed:"WRONG_ANSWER"});
  });
  it("requires exact protected input binding and compile failure for invalid syntax",async()=>{
    const tuple=advertisedTuples.find(row=>row.slug==="contains-duplicate"&&row.language==="java")!,
      prepared=await prepareCase(process.cwd(),tuple,"run",0,"invalid"),failure=(changes:Record<string,unknown>={})=>Buffer.from(JSON.stringify({
        format:"feedcode-runner-phase-failure-v1",inputDigest:prepared.inputDigest,phase:"COMPILE",category:"COMPILE_ERROR",...changes}));
    expect(compareCase(prepared,undefined,failure())).toEqual({passed:true,observed:"COMPILE_ERROR"});
    expect(compareCase(prepared,undefined,failure({phase:"SUPERVISE",category:"INFRASTRUCTURE"})).passed).toBe(false);
    expect(()=>compareCase(prepared,undefined,failure({inputDigest:sha("foreign")}))).toThrow("INVALID_PROTECTED_FAILURE");
  });
  it("uses actual owned native source and ordinal bank while excluding witness/expected from stdin",async()=>{
    const tuple=advertisedTuples.find(row=>row.slug==="create-hello-world-function"&&row.language==="javascript")!,
      prepared=await prepareCase(process.cwd(),tuple,"run",0,"valid"),raw=JSON.parse(prepared.raw);
    expect(raw.program.ordinal).toBe(0);expect(raw.program.witness).toBeUndefined();expect(raw.program.expected).toBeUndefined();
    expect(raw.source).toContain("createHelloWorld");expect(prepared.sourceHash).toBe(sha(raw.source));
    expect(()=>compareCase(prepared,Buffer.from("forged ACCEPTED"),undefined)).toThrow();
  });
});
