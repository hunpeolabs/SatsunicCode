import { mkdtempSync,mkdirSync,copyFileSync,readdirSync,readFileSync,statSync,rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join,resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { describe,it,expect } from "vitest";
describe("operator evidence preflight; no credentials/SDK/provider calls",()=>{
  it("creates missing evidence directories and persists sanitized context failure before paid IO",()=>{
    const root=mkdtempSync(join(tmpdir(),'feedcode-evidence-isolated-'));
    try{
      mkdirSync(join(root,'scripts'));copyFileSync(resolve('scripts/feedcode-vercel-qualification.cjs'),join(root,'scripts/feedcode-vercel-qualification.cjs'));
      const secret='SYNTHETIC_SECRET_MUST_NOT_APPEAR',result=spawnSync(process.execPath,[join(root,'scripts/feedcode-vercel-qualification.cjs'),'--execute-paid'],
        {cwd:root,encoding:'utf8',timeout:10000,env:{FEEDCODE_OPERATOR_QUALIFICATION_APPROVED:'false',FEEDCODE_VERCEL_ACCESS_TOKEN:secret}});
      expect(result.status).toBe(2);const dir=join(root,'docs/evidence/vercel-firebase-dsa-release-v1'),files=readdirSync(dir);
      expect(files).toHaveLength(1);const file=join(dir,files[0]!),raw=readFileSync(file,'utf8'),evidence=JSON.parse(raw);
      expect(evidence.stage).toBe('OPERATOR_CONTEXT');expect(evidence.status).toBe('BLOCKED_OR_UNCERTAIN');
      expect(evidence.failureCode).toBe('QUALIFICATION_OPERATOR_CONTEXT_REQUIRED');
      expect(statSync(file).mode&0o777).toBe(0o600);expect(raw+result.stdout+result.stderr).not.toContain(secret);
      expect(evidence.result).toBeUndefined();
    }finally{rmSync(root,{recursive:true,force:true});}
  });
});
