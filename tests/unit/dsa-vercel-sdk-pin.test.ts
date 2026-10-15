import{mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync}from"node:fs";
import{tmpdir}from"node:os";
import{join,dirname}from"node:path";
import{execFileSync}from"node:child_process";
import{describe,it,expect}from"vitest";
import pin from"../../functions/src/execution/vercel-sdk-pin.generated.json";
import{verifyPinnedVercelSdkFiles,isPinnedVercelSdk}from"../../functions/src/execution/vercel-sdk";
describe("SDK source identity; no SDK import or provider I/O",()=>{
  it("rejects copied/plain handles regardless of claimed version",()=>{
    expect(isPinnedVercelSdk({version:"3.8.0"})).toBe(false);expect(isPinnedVercelSdk(null)).toBe(false);
    expect(pin.files).toHaveProperty("dist/api-client/api-client.cjs");expect(Object.keys(pin.files).length).toBe(44);
  });
  it("detects altered pinned data without running that code",()=>{
    const directory=mkdtempSync(join(tmpdir(),"vercel-sdk-pin-test-"));
    try{
      // This fixture is intentionally incomplete/mismatched, never imported.
      for(const relative of Object.keys(pin.files)){
        const file=join(directory,relative);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,"inert");
      }
      expect(()=>verifyPinnedVercelSdkFiles(directory)).toThrow("SOURCE_MISMATCH");
    }finally{rmSync(directory,{recursive:true,force:true});}
  });
  it.runIf(process.env.DSA_VERCEL_SDK_SOURCE_AUDIT==="1")("verifies exact public tarball-derived44files and rejects one-byte drift",()=>{
    const directory=mkdtempSync(join(tmpdir(),"vercel-sdk-audit-test-"));
    const archive="/private/tmp/feedcode-vercel-sdk-audit-3.8.0/vercel-sandbox-3.8.0.tgz";
    try{
      for(const relative of Object.keys(pin.files)){
        const file=join(directory,relative);mkdirSync(dirname(file),{recursive:true});
        writeFileSync(file,execFileSync("/usr/bin/tar",["-xOf",archive,"package/"+relative],{maxBuffer:2097152}));
      }
      expect(verifyPinnedVercelSdkFiles(directory)).toMatch(/^[a-f0-9]{64}$/);
      const file=join(directory,"dist/command.cjs");writeFileSync(file,readFileSync(file,"utf8")+"\n");
      expect(()=>verifyPinnedVercelSdkFiles(directory)).toThrow("SOURCE_MISMATCH");
    }finally{rmSync(directory,{recursive:true,force:true});}
  });
});
