import { describe, it, expect, vi } from "vitest";
import { createVercelPinnedFetch, vercelRequestBodyHash, type VercelRequestPlan } from "../../functions/src/execution/vercel-transport";
const url = "https://vercel.com/api/v3/sandboxes?teamId=team_inert";
const body = '{"projectId":"prj_inert","persistent":false}';
const plan = (): VercelRequestPlan => ({teamId:"team_inert",projectId:"prj_inert",mode:"FENCED_MUTATION",
  deadlineMs:Date.now()+5000,maxResponseBytes:1024,requests:[{operation:"CREATE",url,bodyHash:vercelRequestBodyHash(body)}]});
describe("Vercel exact one-use SDK HTTP boundary; fake network only",()=>{
  it("captures exact bytes and prevents concurrent CREATE/retry after response",async()=>{
    const network=vi.fn(async()=>new Response('{}'));
    const b=createVercelPinnedFetch(plan(),network);
    await b.fetch(url,{method:"POST",body});
    await expect(b.fetch(url,{method:"POST",body})).rejects.toMatchObject({name:"AbortError"});
    expect(network).toHaveBeenCalledTimes(1);
    expect(network.mock.calls[0]).toBeDefined();
  });
  it("does not resend after429,503or lost network acknowledgement",async()=>{
    for(const status of [429,503,0]) {
      const network=vi.fn(async()=>{if(!status)throw Error("lost");return new Response('{}',{status});});
      const b=createVercelPinnedFetch(plan(),network);
      await b.fetch(url,{method:"POST",body}).catch(()=>undefined);
      await expect(b.fetch(url,{method:"POST",body})).rejects.toMatchObject({name:"AbortError"});
      expect(network).toHaveBeenCalledTimes(1);
    }
  });
  it("rejects scope/body/auto-resume before network and never recovers a spent plan",async()=>{
    for(const [badUrl,badBody] of [[url.replace('team_inert','team_other'),body],[url,body+' '],[url.replace('vercel.com','evil.example'),body]]) {
      const network=vi.fn(async()=>new Response('{}')),b=createVercelPinnedFetch(plan(),network);
      await expect(b.fetch(badUrl!,{method:"POST",body:badBody})).rejects.toThrow();
      expect(network).not.toHaveBeenCalled();
      await expect(b.fetch(url,{method:"POST",body})).rejects.toThrow();
    }
    expect(()=>createVercelPinnedFetch({...plan(),mode:"READ_ONLY",requests:[{operation:"READ",
      url:"https://vercel.com/api/v2/sandboxes/owned?teamId=team_inert&resume=true"}]},globalThis.fetch)).toThrow();
    expect(()=>createVercelPinnedFetch({...plan(),mode:"READ_ONLY"},globalThis.fetch)).toThrow();
    expect(()=>createVercelPinnedFetch({...plan(),mode:"READ_ONLY",requests:[{operation:"READ",
      url:"https://vercel.com/api/v2/sandboxes/owned?teamId=team_inert&resume=false&resume=true"}]},globalThis.fetch)).toThrow();
    expect(()=>createVercelPinnedFetch({...plan(),requests:[{...plan().requests[0]!,operation:"START"}]},globalThis.fetch)).toThrow("ENDPOINT_MISMATCH");
    expect(()=>createVercelPinnedFetch({...plan(),mode:"READ_ONLY",requests:[{operation:"READ",
      url:"https://vercel.com/api/v2/sandboxes?teamId=team_inert&project=prj_other&limit=2"}]},globalThis.fetch)).toThrow();
  });
  it("READ plan cannot start,stop or POST a stdin probe",async()=>{
    const readUrl="https://vercel.com/api/v2/sandboxes/sessions/owned?teamId=team_inert";
    const network=vi.fn(async()=>new Response('{}'));
    const b=createVercelPinnedFetch({...plan(),mode:"READ_ONLY",requests:[{operation:"READ",url:readUrl}]},network);
    await expect(b.fetch(readUrl,{method:"POST",body:'{}'})).rejects.toThrow();
    expect(network).not.toHaveBeenCalled();
  });
  it("semantic file read permits only pinned file/body and separateSTOP supports SDK no-body call",async()=>{
    const readUrl="https://vercel.com/api/v2/sandboxes/sessions/owned/fs/read?teamId=team_inert";
    const raw='{"path":"/root/owned-result"}';
    const network=vi.fn(async()=>new Response('{}'));
    const b=createVercelPinnedFetch({...plan(),mode:"READ_ONLY",requests:[{operation:"READ_FILE",url:readUrl,bodyHash:vercelRequestBodyHash(raw)}]},network);
    await b.fetch(readUrl,{method:"POST",body:raw});
    await expect(b.fetch(readUrl.replace('/read','/write'),{method:"POST",body:raw})).rejects.toThrow();
    const stopUrl="https://vercel.com/api/v2/sandboxes/sessions/owned/stop?teamId=team_inert";
    const stop=createVercelPinnedFetch({...plan(),requests:[{operation:"STOP",url:stopUrl,bodyHash:vercelRequestBodyHash('')}]},network);
    await stop.fetch(stopUrl,{method:"POST"}); expect(network).toHaveBeenCalledTimes(2);
    expect(()=>createVercelPinnedFetch({...plan(),mode:"READ_ONLY",requests:[{operation:"READ_FILE",url:stopUrl,bodyHash:vercelRequestBodyHash(raw)}]},network)).toThrow();
  });
  it("bounded probe/write/EOF sequence cannot be repeated by SDK internal retry",async()=>{
    const stdin="https://vercel.com/api/v2/sandboxes/sessions/owned/cmd/fixed/stdin?teamId=team_inert";
    const bodies=['{}','{"data":"eA==","offset":0}','{"offset":1,"close":true}'];
    const ops=['INPUT_PROBE','INPUT_WRITE','INPUT_EOF'] as const;
    const network=vi.fn(async()=>new Response('{"bytesWritten":1}'));
    const b=createVercelPinnedFetch({...plan(),requests:ops.map((operation,i)=>({operation,url:stdin,bodyHash:vercelRequestBodyHash(bodies[i]!)}))},network);
    for(const raw of bodies)await b.fetch(stdin,{method:"POST",body:raw});
    await expect(b.fetch(stdin,{method:"POST",body:bodies[2]})).rejects.toThrow();expect(network).toHaveBeenCalledTimes(3);
  });
  it("multipleplannedchunks remainonefencedpayload and duplicatechunk neverresends",async()=>{
    const stdin="https://vercel.com/api/v2/sandboxes/sessions/owned/cmd/fixed/stdin?teamId=team_inert";
    const bodies=['{"data":"eA==","offset":0}','{"data":"eA==","offset":1}'];
    const steps=bodies.map(raw=>({operation:"INPUT_WRITE" as const,url:stdin,bodyHash:vercelRequestBodyHash(raw)}));
    const network=vi.fn(async()=>new Response('{}'));
    const b=createVercelPinnedFetch({...plan(),requests:steps},network);
    await b.fetch(stdin,{method:"POST",body:bodies[0]});
    await expect(b.fetch(stdin,{method:"POST",body:bodies[0]})).rejects.toThrow();
    expect(network).toHaveBeenCalledTimes(1);
    expect(()=>createVercelPinnedFetch({...plan(),requests:[steps[0]!,steps[0]!]},network)).toThrow();
  });
  it("deadline, external abort and response overflow retain consumed uncertainty",async()=>{
    const network=vi.fn(async()=>new Response('too large'));
    const b=createVercelPinnedFetch({...plan(),maxResponseBytes:2},network);
    await expect(b.fetch(url,{method:"POST",body})).rejects.toThrow();
    expect(b.observation()).toMatchObject({consumedRequests:1,closed:true});
    const stopped=createVercelPinnedFetch(plan(),network),abort=new AbortController();abort.abort();
    await expect(stopped.fetch(url,{method:"POST",body,signal:abort.signal})).rejects.toThrow();
    expect(stopped.observation().consumedRequests).toBe(0);
    const hang=vi.fn(()=>new Promise<Response>(()=>{}));
    const deadline=createVercelPinnedFetch({...plan(),deadlineMs:Date.now()+20},hang);
    await expect(deadline.fetch(url,{method:"POST",body})).rejects.toMatchObject({name:"AbortError"});
    expect(deadline.observation()).toMatchObject({consumedRequests:1,closed:true});
  });
});
