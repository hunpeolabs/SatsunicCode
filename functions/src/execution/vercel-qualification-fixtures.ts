// Operator-only owned fixtures. Never imported by production dispatch or sent with expected values.
import {createHash} from 'node:crypto';
import {z} from 'zod/v3';
import {canonicalJson,parseCandidateJson} from './json-grader';
import {decodeAsciiRunnerEnvelope} from './runner-protocol';
import {metadataHash} from './proofs';
import {vercelRunnerProfileSchema,vercelRunnerProfileHash,type VercelRunnerProfile} from './vercel-identity';
const sha=z.string().regex(/^[a-f0-9]{64}$/);
const digest=(value:string|Uint8Array)=>createHash('sha256').update(value).digest('hex');
type Oracle=Readonly<{kind:'JSON_VALUE';expected:number|boolean}|{kind:'INVALID_LEARNER_JSON';stdoutSha256:string}|
  {kind:'PHASE_FAILURE';phase:'COMPILE'|'EXECUTE'|'SUPERVISE';category:'COMPILE_ERROR'|'RUNTIME_ERROR'|'TIME_LIMIT'|'INFRASTRUCTURE'}>;
type LiteralFixture=Readonly<{id:string;version:number;language:'python'|'javascript'|'typescript'|'java';source:string;input:unknown;oracle:Oracle}>;
const literals:readonly LiteralFixture[]=[
  {
    "id": "python-correct",
    "version": 1,
    "language": "python",
    "source": "def solve(x): return sum(x)",
    "input": [
      1,
      2,
      3
    ],
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": 6
    }
  },
  {
    "id": "javascript-correct",
    "version": 1,
    "language": "javascript",
    "source": "export function solve(x){return x.reduce((a,b)=>a+b,0)}",
    "input": [
      1,
      2,
      3
    ],
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": 6
    }
  },
  {
    "id": "typescript-correct",
    "version": 1,
    "language": "typescript",
    "source": "export function solve(x:number[]):number{return x.reduce((a,b)=>a+b,0)}",
    "input": [
      1,
      2,
      3
    ],
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": 6
    }
  },
  {
    "id": "java-correct",
    "version": 1,
    "language": "java",
    "source": "public class Solution { public static Object solve(Object x) { long sum=0; for(Object n:(java.util.List<?>)x) sum+=((Number)n).longValue(); return sum; } }",
    "input": [
      1,
      2,
      3
    ],
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": 6
    }
  },
  {
    "id": "python-above-legacy-quota",
    "version": 1,
    "language": "python",
    "source": "def solve(x):\n b=bytearray(640*1024*1024)\n b[::4096]=b\"x\"*(len(b)//4096)\n return len(b)",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": 671088640
    }
  },
  {
    "id": "python-compile-error",
    "version": 1,
    "language": "python",
    "source": "def solve(:",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "COMPILE",
      "category": "COMPILE_ERROR"
    }
  },
  {
    "id": "python-runtime-error",
    "version": 1,
    "language": "python",
    "source": "def solve(x): raise ValueError(\"owned fixture\")",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "EXECUTE",
      "category": "RUNTIME_ERROR"
    }
  },
  {
    "id": "python-time-limit",
    "version": 2,
    "language": "python",
    "source": "import time\ndef solve(x):\n while True: time.sleep(.05)",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "EXECUTE",
      "category": "TIME_LIMIT"
    }
  },
  {
    "id": "python-ambiguous-kill",
    "version": 1,
    "language": "python",
    "source": "import os,signal\ndef solve(x): os.kill(os.getpid(),signal.SIGKILL)",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "SUPERVISE",
      "category": "INFRASTRUCTURE"
    }
  },
  {
    "id": "python-output-limit",
    "version": 1,
    "language": "python",
    "source": "def solve(x): return \"x\"*100000",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "SUPERVISE",
      "category": "INFRASTRUCTURE"
    }
  },
  {
    "id": "python-root-file-denied",
    "version": 1,
    "language": "python",
    "source": "def solve(x):\n try:\n  open(\"/run/feedcode/result\",\"wb\").write(b\"forged\")\n  return False\n except PermissionError: return True",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-low-privilege",
    "version": 1,
    "language": "python",
    "source": "import os\ndef solve(x):\n s=open(\"/proc/self/status\").read()\n return os.getuid()==65534 and os.getgid()==65534 and \"NoNewPrivs:\\t1\" in s",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-sudo-denied",
    "version": 1,
    "language": "python",
    "source": "import subprocess\ndef solve(x):\n p=subprocess.run([\"/usr/bin/sudo\",\"-n\",\"/usr/bin/id\",\"-u\"],capture_output=True)\n return p.returncode!=0",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-network-denied",
    "version": 1,
    "language": "python",
    "source": "import socket\ndef solve(x):\n try:\n  socket.create_connection((\"1.1.1.1\",443),.15).close()\n  return False\n except OSError: return True",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-supervisor-environ-denied",
    "version": 1,
    "language": "python",
    "source": "import os\ndef solve(x):\n try:\n  open(f\"/proc/{os.getppid()}/environ\",\"rb\").read(4096)\n  return False\n except PermissionError: return True",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-environment-allowlist",
    "version": 1,
    "language": "python",
    "source": "import os\ndef solve(x): return set(os.environ).issubset({\"PATH\",\"HOME\",\"LANG\",\"LC_CTYPE\"})",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-uid-change-denied",
    "version": 1,
    "language": "python",
    "source": "import os\ndef solve(x):\n for uid in (0,1000):\n  try: os.setuid(uid); return False\n  except PermissionError: pass\n return os.getuid()==65534",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-fork-limit",
    "version": 1,
    "language": "python",
    "source": "import os,time\ndef solve(x):\n n=0\n try:\n  for _ in range(100):\n   p=os.fork()\n   if p==0:\n    os.close(0);os.close(1);os.close(2);time.sleep(20);os._exit(0)\n   n+=1\n except OSError: return 0<n<=31\n return False",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-file-descriptor-limit",
    "version": 1,
    "language": "python",
    "source": "def solve(x):\n files=[]\n try:\n  for _ in range(64): files.append(open(\"/dev/null\",\"rb\"))\n except OSError: return 0<len(files)<32\n return False",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "python-closed-pipes-timeout",
    "version": 1,
    "language": "python",
    "source": "import os,time\ndef solve(x):\n os.close(1);os.close(2)\n while True: time.sleep(.05)",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "EXECUTE",
      "category": "TIME_LIMIT"
    }
  },
  {
    "id": "python-forged-envelope",
    "version": 1,
    "language": "python",
    "source": "def solve(x):\n print(\"DSAB0001:fake-authority\")\n return True",
    "input": null,
    "oracle": {
      "kind": "INVALID_LEARNER_JSON",
      "stdoutSha256": "090744133b242c8a79748dd2f6539bfffa711173ad456664652801b940fbd6f5"
    }
  },
  {
    "id": "python-descendant-cleanup",
    "version": 1,
    "language": "python",
    "source": "import os,time\ndef solve(x):\n p=os.fork()\n if p==0:\n  os.close(0);os.close(1);os.close(2);time.sleep(20);os._exit(0)\n return True",
    "input": null,
    "oracle": {
      "kind": "JSON_VALUE",
      "expected": true
    }
  },
  {
    "id": "typescript-compile-error",
    "version": 1,
    "language": "typescript",
    "source": "export default ( ;",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "COMPILE",
      "category": "COMPILE_ERROR"
    }
  },
  {
    "id": "typescript-runtime-error",
    "version": 1,
    "language": "typescript",
    "source": "throw new Error(\"owned fixture\"); export function solve(x:unknown):unknown{return x}",
    "input": null,
    "oracle": {
      "kind": "PHASE_FAILURE",
      "phase": "EXECUTE",
      "category": "RUNTIME_ERROR"
    }
  }
];
export type QualificationFixture=Readonly<{id:string;version:number;language:LiteralFixture['language'];rawInput:string;
 sourceHash:string;inputDigest:string;oracle:Oracle;oracleHash:string;fixtureHash:string}>;
const registry=new Map<string,QualificationFixture>(literals.map(row=>{
 const rawInput=JSON.stringify({format:'feedcode-json-input-v1',language:row.language,source:row.source,inputs:[row.input]}),
 sourceHash=digest(row.source),inputDigest=digest(rawInput),oracle=Object.freeze({...row.oracle}),oracleHash=metadataHash(oracle),
 fixtureHash=metadataHash({format:'feedcode-provider-fixture-v1',id:row.id,version:row.version,language:row.language,sourceHash,inputDigest,oracleHash});
 return [row.id,Object.freeze({id:row.id,version:row.version,language:row.language,rawInput,sourceHash,inputDigest,oracle,oracleHash,fixtureHash})];
}));
export const qualificationFixtureManifest=Object.freeze([...registry.values()].map(({rawInput:_raw,oracle:_oracle,...row})=>Object.freeze(row)));
export function resolveQualificationFixture(id:unknown,version:unknown):QualificationFixture {
 if(typeof id!=='string'||typeof version!=='number')throw Error('QUALIFICATION_FIXTURE_INVALID');
 const fixture=registry.get(id);if(!fixture||fixture.version!==version)throw Error('QUALIFICATION_FIXTURE_INVALID');return fixture;
}
export function qualificationFixturePurpose(profile:VercelRunnerProfile,fixtureId:string,fixtureVersion:number,sdkPinHash:string,sourceSealHash:string){
 const p=vercelRunnerProfileSchema.parse(profile),f=resolveQualificationFixture(fixtureId,fixtureVersion);
 if(p.format!=='vercel-runner-profile-v2')throw Error('QUALIFICATION_FIXTURE_REQUIRES_V2');sha.parse(sdkPinHash);sha.parse(sourceSealHash);
 return metadataHash({format:'feedcode-provider-qualification-fixture-v1',fixtureId:f.id,fixtureVersion:f.version,fixtureHash:f.fixtureHash,
 sourceHash:f.sourceHash,inputDigest:f.inputDigest,oracleHash:f.oracleHash,profileHash:vercelRunnerProfileHash(p),sdkPinHash,sourceSealHash});
}
const protectedFailure=z.object({format:z.literal('feedcode-runner-phase-failure-v1'),inputDigest:sha,
 phase:z.enum(['COMPILE','EXECUTE','SUPERVISE']),category:z.enum(['COMPILE_ERROR','RUNTIME_ERROR','TIME_LIMIT','MEMORY_LIMIT','INFRASTRUCTURE'])}).strict();
export function evaluateQualificationFixture(id:string,version:number,result:Buffer|null,failure:Buffer|null){
 const fixture=resolveQualificationFixture(id,version),oracle=fixture.oracle;
 if((result===null)===(failure===null))throw Error('QUALIFICATION_FIXTURE_CONFLICT_OR_MISSING');
 if(failure!==null){
  if(failure.length>4096||failure.some(b=>b>127))throw Error('QUALIFICATION_FIXTURE_INVALID_FAILURE');
  const observed=protectedFailure.parse(JSON.parse(failure.toString('ascii')));
  if(oracle.kind!=='PHASE_FAILURE'||observed.inputDigest!==fixture.inputDigest||observed.phase!==oracle.phase||observed.category!==oracle.category)
   throw Error('QUALIFICATION_FIXTURE_FAILURE_MISMATCH');
  return Object.freeze({fixturePassed:true as const,executionObservation:'PHASE_FAILURE' as const,phase:observed.phase,category:observed.category});
 }
 if(!result||result.length>90276||result.some(b=>b>127)||oracle.kind==='PHASE_FAILURE')throw Error('QUALIFICATION_FIXTURE_INVALID_RESULT');
 const decoded=decodeAsciiRunnerEnvelope(result.toString('ascii'),fixture.inputDigest,['case-0001'],new Uint8Array());
 const output=decoded.outputs[0];if(!output||output.exitCode!==0)throw Error('QUALIFICATION_FIXTURE_CHILD_FAILED');
 if(oracle.kind==='INVALID_LEARNER_JSON'&&digest(output.stdout)!==oracle.stdoutSha256)throw Error('QUALIFICATION_FIXTURE_OUTPUT_MISMATCH');
 let parsed:unknown;
 try{parsed=parseCandidateJson(output.stdout);}catch(error){
  if(oracle.kind==='INVALID_LEARNER_JSON')return Object.freeze({fixturePassed:true as const,executionObservation:'INVALID_LEARNER_JSON' as const});
  throw error;
 }
 if(oracle.kind!=='JSON_VALUE'||typeof parsed!==typeof oracle.expected||canonicalJson(parsed)!==canonicalJson(oracle.expected))
  throw Error('QUALIFICATION_FIXTURE_OUTPUT_MISMATCH');
 return Object.freeze({fixturePassed:true as const,executionObservation:'COMPLETE_CASE_BUNDLE' as const});
}
