/** Owned author checks only. Never a learner execution or protected runtime qualification. */
import { describe, it, expect } from "vitest";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { publicInvocations, resolvePublicInvocation } from "../../content/original/js/public-invocations";
import { parsePublicInvocation, assertPublicObservationBounds, type PublicInvocation } from "../../content/original/js/public-invocation-schema";
import { javascript } from "../../content/original/js/public";
import { hashPublicArtifact, parseDsaDraftIndex } from "../../content/original/dsa/public-index-contract";
import draftIndex from "../../content/original/dsa/public-index.generated.json";
import { javascriptKits } from "../../content/private/js/private";
import { runOwnedPublicInvocation, projectPublicWitness, type OwnedFactory } from "../../content/private/js/public-invocation-driver";
import { expectedPublicInvocation } from "../../content/private/js/public-invocation-expected";
import type { AuthorEnvironment } from "../../content/private/js/fixtures";
const digest = (utf8: Uint8Array): Promise<string> => Promise.resolve(createHash("sha256").update(utf8).digest("hex"));
const equal = (a: unknown,b: unknown): boolean => JSON.stringify(a)===JSON.stringify(b);
const row = (n:number,o=0): PublicInvocation => {
  const found=publicInvocations.find(x=>x.caseId===`dsa-${n}-v${n===434||n===443?2:1}/public/${o}`);
  if(!found)throw Error("MISSING_TEST_REGISTRATION");return found;
};
const kit = (r:PublicInvocation) => {
  const found=javascriptKits.find(x=>x.slug===r.binding.slug);if(!found)throw Error("MISSING_OWNED_KIT");return found;
};
describe("native PUBLIC90 exact owned scripts; no candidate source loader",()=>{
  it("binds exactly30 current immutable artifacts and90 unique ordinals without public edits",async()=>{
    const entries=parseDsaDraftIndex(draftIndex).entries.filter(x=>x.interface==="js-semantics-v1");
    expect(entries).toHaveLength(30);expect(publicInvocations).toHaveLength(90);
    expect(new Set(publicInvocations.map(x=>x.caseId)).size).toBe(90);
    for(let i=0;i<30;i++){
      const p=javascript[i]!, binding=entries[i]!;
      expect(binding.slug).toBe(p.slug);expect(binding.revision).toBe(p.revision);
      expect(await hashPublicArtifact(p,digest)).toBe(binding.publicArtifactHash);
      const three=publicInvocations.slice(i*3,i*3+3);
      expect(three.map(x=>x.ordinal)).toEqual([0,1,2]);
      for(const r of three){
        expect(parsePublicInvocation(r)).toBe(r);
        expect(r.binding).toEqual({slug:p.slug,revision:p.revision,interface:"js-semantics-v1",hashFormat:"dsa-public-artifact-v1",publicArtifactHash:binding.publicArtifactHash});
        expect(r.entrypoint).toEqual(p.entrypoint);expect(Object.isFrozen(r.actions)).toBe(true);
        expect(resolvePublicInvocation(r.binding,r.ordinal)).toBe(r);
      }
    }
    for(const [path,hash] of [
      ["content/original/js/public.ts","3c00d92ead5d6fb471a44c41182a1ac39cdc89d0e297755a64bd9e13e32b779e"],
      ["content/original/js/schema.ts","5a6ded83ec766758d454b6be97a8569f53bb372ebb3d9a7b1dbec865cbcf705c"],
      ["content/original/dsa/public-index.generated.json","b456091793a10f8bee09677ab465d4620dd439d74baeaf653faedc4061e98812"],
    ]) expect(createHash("sha256").update(await readFile(path!)).digest("hex")).toBe(hash);
  });
  for(const r of publicInvocations){
    it(`${r.caseId} exact public callbacks/identity/control/time against independent observations`,async()=>{
      const before=JSON.stringify(r), expected=expectedPublicInvocation(r);
      assertPublicObservationBounds(expected);
      const actual=await runOwnedPublicInvocation(r);assertPublicObservationBounds(actual);
      expect(actual).toEqual(expected);expect(JSON.stringify(r)).toBe(before);
      const projected=projectPublicWitness(r,actual), w=r.witness;
      expect(projected).toEqual(w.kind==="values"?w.values:w.kind==="identity"?true:w.kind==="schedule"?w.times:w.names);
      expect(await runOwnedPublicInvocation(r)).toEqual(expected); // fresh case state / deterministic typed trace
    },10000);
  }
  for(const p of javascript){
    it(`${p.slug}: a concrete public wrong model differs without private-scenario substitution`,async()=>{
      const records=publicInvocations.filter(x=>x.binding.slug===p.slug), k=kit(records[0]!);
      // The existing JSON-key memo mutant targets undefined/null private properties, absent
      // from its displayed examples. Use this separate public number/string collision mutant.
      const factory:OwnedFactory=p.slug==="memoize"?()=>({memoize:(fn:Function)=>{
        const values=new Map<string,unknown>();return (...args:unknown[])=>{
          const key=args.map(String).join("|");if(values.has(key))return values.get(key);
          const value=Reflect.apply(fn,undefined,args);values.set(key,value);return value;
        };
      }}):k.wrong;
      let distinguished=false;
      for(const r of records){
        try { if(!equal(await runOwnedPublicInvocation(r,factory),expectedPublicInvocation(r))){distinguished=true;break;} }
        catch(error){expect(error).toBeDefined();distinguished=true;break;}
      }
      expect(distinguished).toBe(true);
    },10000);
  }
  it("rejects stale binding/ordinal/program before any owned factory is invoked",async()=>{
    const r=row(421), stale={...r.binding,publicArtifactHash:"0".repeat(64)};
    expect(()=>resolvePublicInvocation(stale,0)).toThrow();expect(()=>resolvePublicInvocation(r.binding,3)).toThrow();
    let called=false;const changed=structuredClone(r);changed.actions.push({op:"call",label:"extra",phase:"call",target:"g",receiver:{kind:"undefined"},args:[],capture:"value"});
    await expect(runOwnedPublicInvocation(changed,env=>{called=true;return kit(r).reference(env);})).rejects.toThrow("UNREGISTERED_PUBLIC_NATIVE_SCRIPT");expect(called).toBe(false);
    expect(()=>parsePublicInvocation({...r,unexpected:true})).toThrow();
    expect(()=>parsePublicInvocation({...r,ordinal:1})).toThrow();
    const badEntry=structuredClone(r);badEntry.entrypoint.name="notTheExport";
    await expect(runOwnedPublicInvocation(badEntry)).rejects.toThrow("UNREGISTERED_PUBLIC_NATIVE_SCRIPT");
  });
  it("rejects unknown callbacks, arity drift, unsafe values, forward refs and extra fields",()=>{
    const base=row(424), clone=()=>structuredClone(base);
    const callback=clone(); const c=callback.actions.find(x=>x.op==="callback")!;
    if(c.op!=="callback")throw Error("MISSING_CALLBACK");c.spec.arity=0;expect(()=>parsePublicInvocation(callback)).toThrow();
    const unknown=clone();Object.assign(unknown.actions.find(x=>x.op==="callback")!,{spec:{id:"eval",arity:0,observeReceiver:true}});expect(()=>parsePublicInvocation(unknown)).toThrow();
    for(const bad of [{kind:"scalar",value:1.5},{kind:"scalar",value:1000001},{kind:"scalar",value:"\ud800"},{kind:"ref",handle:"later"},{kind:"object",entries:[["x",{kind:"undefined"}],["x",{kind:"undefined"}]]}]){
      const r=clone();Object.assign(r.actions[0]!,{value:bad});expect(()=>parsePublicInvocation(r)).toThrow();
    }
    const duplicate=clone();duplicate.actions.push({...duplicate.actions[0]!});expect(()=>parsePublicInvocation(duplicate)).toThrow();
    const tooMany=clone();tooMany.actions=Array.from({length:97},()=>tooMany.actions[0]!);expect(()=>parsePublicInvocation(tooMany)).toThrow();
    const arbitraryMethod=structuredClone(row(423));Object.assign(arbitraryMethod.actions[1]!,{method:"constructor"});expect(()=>parsePublicInvocation(arbitraryMethod)).toThrow();
    const badTime=structuredClone(row(431));Object.assign(badTime.actions[1]!,{time:10001});expect(()=>parsePublicInvocation(badTime)).toThrow();
    const backwards=structuredClone(row(431));Object.assign(backwards.actions[3]!,{time:2});expect(()=>parsePublicInvocation(backwards)).toThrow();
  });
  it("preflights cyclic/deep/oversized raw descriptors before recursion",()=>{
    const cyclic=structuredClone(row(424));(cyclic.actions[0] as unknown as Record<string,unknown>).value=cyclic;
    expect(()=>parsePublicInvocation(cyclic)).toThrow();
    let v:unknown={kind:"scalar",value:0};for(let i=0;i<40;i++)v={kind:"array",items:[v]};
    const deep=structuredClone(row(424));Object.assign(deep.actions[0]!,{value:v});expect(()=>parsePublicInvocation(deep)).toThrow();
    const sparse=structuredClone(row(424)); const items:unknown[] = new Array(1);Object.assign(items,{extra:{kind:"undefined"}});Object.assign(sparse.actions[0]!,{value:{kind:"array",items}});expect(()=>parsePublicInvocation(sparse)).toThrow();
    const long=structuredClone(row(424));Object.assign(long.actions[0]!,{value:{kind:"array",items:Array.from({length:65},()=>({kind:"undefined"}))}});expect(()=>parsePublicInvocation(long)).toThrow();
  });
  it("strictly distinguishes undefined/null/known throw identity and validates observer envelopes",()=>{
    const expected=expectedPublicInvocation(row(428,1));expect(expected.some(x=>x.tag==="throw"&&x.value.kind==="ref"&&x.value.handle==="e")).toBe(true);
    for(const bad of [
      [{tag:"return",label:"r0",phase:"call",value:{kind:"undefined",value:null}}],
      [{tag:"promise",label:"p",state:"pending",time:0,value:{kind:"undefined"}}],
      [{tag:"iterator",label:"r0",done:"true",value:{kind:"undefined"}}],
      [{tag:"check",label:"x",value:true,unexpected:1}],
      [{tag:"return",label:"r0",phase:"call",value:{kind:"scalar",value:Number.MAX_SAFE_INTEGER+1}}],
      Array.from({length:129},()=>({tag:"callback",label:"fn",ordinal:0,time:0,args:[]})),
    ])expect(()=>assertPublicObservationBounds(bad)).toThrow();
    assertPublicObservationBounds([{tag:"return",label:"r0",phase:"call",value:{kind:"scalar",value:2000000}}]);
  });
  it("audits fresh realm prototypes before the owned factory executes",async()=>{
    const r=row(443), k=kit(r);
    await expect(runOwnedPublicInvocation(r,env=>{
      Object.defineProperty(env.realm.Array.prototype,"unapproved",{value:true,configurable:true});
      return k.reference(env);
    })).rejects.toThrow("AUTHOR_UNEXPECTED_PROTOTYPE_MUTATION");
    expect(await runOwnedPublicInvocation(r)).toEqual(expectedPublicInvocation(r));
  });
  it("does not add a compose callback receiver constraint",async()=>{
    const r=row(427), factory:OwnedFactory=()=>({compose:(functions:Function[])=>(x:unknown)=>{
      let value=x;for(let i=functions.length-1;i>=0;i--)value=Reflect.apply(functions[i]!,{benign:true},[value]);return value;
    }});
    expect(await runOwnedPublicInvocation(r,factory)).toEqual(expectedPublicInvocation(r));
  });
  it("uses native Promise/generator brands, without host instanceof assumptions",async()=>{
    await expect(runOwnedPublicInvocation(row(431),()=>({sleep:()=>({then:()=>undefined})}))).rejects.toThrow("AUTHOR_EXPECTED_NATIVE_PROMISE");
    await expect(runOwnedPublicInvocation(row(449),()=>({fibonacci:()=>[0,1,1,2,3,5,8]}))).rejects.toThrow("AUTHOR_EXPECTED_NATIVE_GENERATOR");
  });
  it("disposes a partial throttle clock without draining additional callbacks",async()=>{
    const r=row(436,2), k=kit(r);let captured:AuthorEnvironment|undefined;
    const actual=await runOwnedPublicInvocation(r,env=>{captured=env;return k.reference(env);});
    expect(actual).toEqual(expectedPublicInvocation(r));expect(captured!.clock.now).toBe(7);
    expect(captured!.clock.activeTimers).toBe(0);expect(actual.filter(x=>x.tag==="callback").map(x=>x.time)).toEqual([0,7]);
  });
  it("catches callback floods from a bounded OWNED wrong model",async()=>{
    await expect(runOwnedPublicInvocation(row(424),()=>({mapValues:(_a:unknown,fn:Function)=>{
      for(let i=0;i<129;i++)Reflect.apply(fn,undefined,[3,0]);return[];
    }}))).rejects.toThrow("AUTHOR_PUBLIC_CALLBACK_EXCESS");
  });
  it("keeps independent expectations independent and returned copies isolated",async()=>{
    const file=await readFile("content/private/js/public-invocation-expected.ts","utf8");
    expect(file).not.toMatch(/from\s+["'][^"']*(?:public-invocations|public-invocation-driver|\.\/private|\.\/fixtures)["']/);
    const r=row(421), first=expectedPublicInvocation(r);first.splice(0);
    expect(expectedPublicInvocation(r)).toHaveLength(2);
    const expected=expectedPublicInvocation(row(431,2));assertPublicObservationBounds(expected);
    expect(expected.find(x=>x.tag==="promise"&&x.state==="fulfilled")).toMatchObject({time:8});
  });
  it("measures all90 independent cases and30 three-case aggregates without claiming a transport qualification",()=>{
    const sizes:number[]=[];
    for(const r of publicInvocations){const expected=expectedPublicInvocation(r);assertPublicObservationBounds(expected);sizes.push(Buffer.byteLength(JSON.stringify(expected)));}
    expect(sizes).toHaveLength(90);expect(Math.max(...sizes)).toBeLessThanOrEqual(65536);
    for(let i=0;i<30;i++)expect(Buffer.byteLength(JSON.stringify(publicInvocations.slice(i*3,i*3+3).map(r=>({caseId:r.caseId,observations:expectedPublicInvocation(r)}))))).toBeLessThanOrEqual(65536);
    // Only this small author envelope is measured. Native authenticated frames/stdout/stderr,
    // bank export/signature, JS/TS compile receipts and protected provider execution are absent.
  });
});
