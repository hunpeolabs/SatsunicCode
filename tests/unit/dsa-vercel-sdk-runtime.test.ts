import{describe,it,expect,vi}from"vitest";
import{loadPinnedVercelSdk,isPinnedVercelSdk}from"../../functions/src/execution/vercel-sdk";
import{createVercelPinnedFetch,vercelRequestBodyHash,type VercelRequestPlan}from"../../functions/src/execution/vercel-transport";
const directory=process.env.DSA_VERCEL_SDK_CANDIDATE;
const image="owned/runner@sha256:"+"a".repeat(64),name="dsa-"+"b".repeat(59),sessionId="session_inert",commandId="command_inert";
const target={teamId:"team_inert",projectId:"prj_inert",token:"inert-personal-access-token-not-a-credential"};
const url=(path:string)=>"https://vercel.com/api"+path+"?teamId=team_inert";
const params={...target,name,image,region:"iad1",persistent:false,networkPolicy:"deny-all",resources:{vcpus:1},timeout:60000};
const createBody=JSON.stringify({projectId:target.projectId,ports:[],timeout:60000,resources:{vcpus:1},image,name,persistent:false,networkPolicy:{mode:"deny-all"},region:"iad1"});
const at=Date.now();
const session=(status="running")=>({id:sessionId,memory:2048,vcpus:1,region:"iad1",timeout:60000,status,
  requestedAt:at,startedAt:at,createdAt:at,updatedAt:at,cwd:"/opt/satscode",networkPolicy:{mode:"deny-all"}});
const sandbox=()=>({name,persistent:false,image,currentSessionId:sessionId,status:"running",createdAt:at,updatedAt:at});
const command=()=>({id:commandId,name:"/usr/local/bin/python3.13",args:["-I","/opt/satscode/native/main.py"],cwd:"/opt/satscode",sessionId,exitCode:null,startedAt:at});
type Command={cmdId:string;writeStdin(raw:string):Promise<void>;closeStdin():Promise<void>};
type Session={sessionId:string;runCommand(params:unknown):Promise<Command>;readFileToBuffer(params:unknown):Promise<Buffer|null>;stop():Promise<unknown>};
type Sandbox={currentSession():Session};
const plan=(requests:VercelRequestPlan['requests']):VercelRequestPlan=>({teamId:target.teamId,projectId:target.projectId,mode:"FENCED_MUTATION",deadlineMs:Date.now()+5000,maxResponseBytes:1048576,requests});
describe.runIf(Boolean(directory))("actualSDK3.8source-sealed import with HTTP stubs only; no livecredentials/provider",()=>{
  it("usesactualCREATE/START/probe/write/EOF/file-read/STOP once throughcapturedfetch",async()=>{
    const sdk=await loadPinnedVercelSdk(directory);expect(isPinnedVercelSdk(sdk)).toBe(true);
    const cmdPath=`/v2/sandboxes/sessions/${sessionId}/cmd`,stdin=cmdPath+`/${commandId}/stdin`;
    const startBody=JSON.stringify({command:command().name,args:command().args,cwd:"/opt/satscode",env:{},sudo:true,attachStdin:true});
    const readBody=JSON.stringify({path:"/run/feedcode/result"});
    const expected=[{operation:"CREATE",url:url('/v3/sandboxes'),body:createBody},
      {operation:"START",url:url(cmdPath),body:startBody},{operation:"INPUT_PROBE",url:url(stdin),body:'{}'},
      {operation:"INPUT_WRITE",url:url(stdin),body:'{"data":"eA==","offset":0}'},
      {operation:"INPUT_EOF",url:url(stdin),body:'{"offset":1,"close":true}'},
      {operation:"READ_FILE",url:url(`/v2/sandboxes/sessions/${sessionId}/fs/read`),body:readBody},
      {operation:"STOP",url:url(`/v2/sandboxes/sessions/${sessionId}/stop`),body:''}] as const;
    let count=0;
    const network=vi.fn(async()=>{
      const stage=count++; const data=stage===0?{sandbox:sandbox(),session:session(),routes:[]}:stage===1?{command:command()}:
        stage<5?{command:command(),bytesWritten:stage===2?0:1}:stage===6?{session:session('stopped')}:undefined;
      return new Response(stage===5?Buffer.from('owned-root-result'):JSON.stringify(data),{headers:{'content-type':stage===5?'application/octet-stream':'application/json'}});
    });
    const b=createVercelPinnedFetch(plan(expected.map(({operation,url,body})=>({operation,url,bodyHash:vercelRequestBodyHash(body)}))),network);
    const box=await sdk.create({...params,fetch:b.fetch}) as Sandbox;
    const owned=box.currentSession();expect(owned.sessionId).toBe(sessionId);
    const cmd=await owned.runCommand({cmd:command().name,args:command().args,cwd:'/opt/satscode',sudo:true,stdin:true,detached:true});
    expect(cmd.cmdId).toBe(commandId);await cmd.writeStdin('x');await cmd.closeStdin();
    expect((await owned.readFileToBuffer({path:'/run/feedcode/result'}))?.toString()).toBe('owned-root-result');
    await owned.stop();expect(network).toHaveBeenCalledTimes(7);expect(b.observation().consumedRequests).toBe(7);
    expect(isPinnedVercelSdk({...sdk})).toBe(false);
  });
  it("actualSDKCREATE retries cannot reachnetwork twice on503or lostACK",async()=>{
    const sdk=await loadPinnedVercelSdk(directory);
    for(const status of [503,0]){
      const network=vi.fn(async()=>{if(!status)throw Error('ownedlostACK');return new Response('{}',{status});});
      const b=createVercelPinnedFetch(plan([{operation:'CREATE',url:url('/v3/sandboxes'),bodyHash:vercelRequestBodyHash(createBody)}]),network);
      await expect(sdk.create({...params,fetch:b.fetch})).rejects.toThrow();expect(network).toHaveBeenCalledTimes(1);
    }
  });
});
