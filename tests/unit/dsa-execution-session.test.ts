import {createHash} from 'node:crypto';
import {describe,it,expect,vi} from 'vitest';
import {DsaSessionRequired,DsaRequestNotSent} from '../../apps/web/src/features/workspace/dsa-execution-errors';
import {createDsaExecutionSession,type DsaExecutionClientPort} from '../../apps/web/src/features/workspace/dsa-execution-session';
import type {DsaExecutionInput} from '../../packages/contracts/src/execution';
const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
const id='00000000-0000-4000-8000-000000000001';
const context={schemaVersion:'dsa-execution-v1',problemRevision:'dsa-001-v1',hashFormat:'dsa-public-artifact-v1',publicArtifactHash:'a'.repeat(64),interface:'json-solve-v1',language:'python',publicExampleOrdinal:0};
function fixture(){
  let mono=1, input:DsaExecutionInput, reply:unknown;
  const records=new Map<string,string>();
  const journal={getItem:(k:string)=>records.get(k)??null,setItem:(k:string,v:string)=>{records.set(k,v);},removeItem:(k:string)=>{records.delete(k);}};
  const job=(state='PREPARED',revision=0)=>({...context,schemaVersion:undefined,requestId:input.requestId,sourceHash:sha(input.source),mode:input.mode,
    publicExampleOrdinal:input.mode==='run'?0:undefined,state,revision,createdAtMs:1000,changedAtMs:1000+revision,
    ...(state==='EVALUATED'?{result:{kind:'TRUSTED_EVALUATION',verdict:'ACCEPTED'}}:{})});
  const result=(state='PREPARED',revision=0)=>{const value=job(state,revision);delete value.schemaVersion;if(input.mode==='submit')delete value.publicExampleOrdinal;
    return {schemaVersion:'dsa-execution-job-v1',kind:'FOUND',job:value};};
  const port:DsaExecutionClientPort={capabilities:vi.fn(async()=>({...context,schemaVersion:'dsa-execution-capabilities-v1',run:{available:true,policyRevision:'a'.repeat(64)},submit:{available:true,policyRevision:'a'.repeat(64)},checkedAtMs:1000,expiresAtMs:2000})),
    create:vi.fn(async(i)=>{input=i;reply=result();return reply;}),read:vi.fn(async()=>reply),cancel:vi.fn(async()=>({schemaVersion:'dsa-execution-cancel-v1',kind:'CANCELLED',job:(result('CANCELLED',1) as any).job}))};
  const open=(owner='owner-a')=>createDsaExecutionSession(owner,context,port,journal,{digest:async s=>sha(s),uuid:()=>id,monotonic:()=>mono});
  return {port,journal,records,open,advance:(n:number)=>{mono+=n;},setReply:(r:unknown)=>{reply=r;},result};
}
describe('client correlation and uncertainty, synthetic wire data only',()=>{
  it('known pre-transport auth refusal clears only unsent correlation and permits a fresh intent after sign-in',async()=>{
    const f=fixture(),s=await f.open();await s.refresh();
    vi.mocked(f.port.create).mockRejectedValueOnce(new DsaRequestNotSent());
    await s.start('submit','owned');expect(s.snapshot().status).toBe('auth-required');expect(s.hasRequest()).toBe(false);expect(f.records.size).toBe(0);
    await s.refresh();await s.start('submit','owned');expect(s.snapshot().status).toBe('pending');
  });
  it('expired auth keeps the same request readable after reauthentication without another create',async()=>{
    const f=fixture(),s=await f.open();await s.refresh();await s.start('submit','owned');
    vi.mocked(f.port.read).mockRejectedValueOnce(new DsaSessionRequired());await s.observe();
    expect(s.snapshot().status).toBe('auth-required');expect(s.hasRequest()).toBe(true);expect(s.canStart('submit')).toBe(false);
    await s.start('submit','changed');expect(f.port.create).toHaveBeenCalledTimes(1);
    f.setReply(f.result('EVALUATED',1));await s.observe();expect(s.snapshot().status).toBe('terminal');expect(f.port.create).toHaveBeenCalledTimes(1);
  });
  it('latches rapid clicks before digest and journals before one create',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();await Promise.all([session.start('submit','owned inert data'),session.start('submit','owned inert data')]);
    expect(f.port.create).toHaveBeenCalledTimes(1);expect(session.snapshot().status).toBe('pending');
    const stored=JSON.parse([...f.records.values()][0]!);expect(Object.keys(stored).sort()).toEqual(['mode','requestId','sourceHash']);expect(JSON.stringify(stored)).not.toContain('owned inert data');
  });
  it('lost admission ACK and NOT_FOUND never allow a new UUID or automatic POST',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();vi.mocked(f.port.create).mockRejectedValueOnce(Error('synthetic offline'));
    await session.start('run','owned');expect(session.snapshot().status).toBe('unknown');
    f.setReply({schemaVersion:'dsa-execution-job-v1',kind:'NOT_FOUND',requestId:id});await session.observe();await session.start('run','changed');
    expect(session.snapshot().status).toBe('unknown');expect(f.port.create).toHaveBeenCalledTimes(1);expect(f.port.read).toHaveBeenCalledWith({requestId:id});
  });
  it('reload restores read-only correlation and a different account cannot inherit it',async()=>{
    const f=fixture(),first=await f.open();await first.refresh();await first.start('submit','owned');first.dispose();
    const next=await f.open();expect(next.snapshot().status).toBe('unknown');await next.observe();expect(next.snapshot().status).toBe('pending');
    const other=await f.open('owner-b');expect(other.snapshot().status).toBe('empty');expect(f.port.create).toHaveBeenCalledTimes(1);
  });
  it('rejects foreign source/request/context and never displays its verdict',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();await session.start('submit','owned');
    const r=f.result('EVALUATED',1) as any;r.job.sourceHash='b'.repeat(64);f.setReply(r);await session.observe();
    expect(session.snapshot().status).toBe('unknown');expect(session.snapshot().job?.result).toBeUndefined();
  });
  it('older revisions cannot overwrite a terminal result',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();await session.start('submit','owned');f.setReply(f.result('EVALUATED',2));await session.observe();
    expect(session.snapshot().status).toBe('terminal');expect(f.records.size).toBe(0);f.setReply(f.result('PREPARED',0));await session.observe();expect(session.snapshot().job?.revision).toBe(2);
  });
  it('expired capabilities and invalid UTF8 do not reach create',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();await session.start('run','\ud800');expect(f.port.create).not.toHaveBeenCalled();
    f.advance(1000);await session.start('run','owned');expect(f.port.create).not.toHaveBeenCalled();expect(session.snapshot().status).toBe('unavailable');
  });
  it('a reversed clock and capabilities expiring during hashing cannot start a request',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();f.advance(-1);
    expect(session.canStart('run')).toBe(false);await session.start('run','owned');expect(f.port.create).not.toHaveBeenCalled();
    let mono=1;const delayed=fixture();const next=await createDsaExecutionSession('owner-a',context,delayed.port,delayed.journal,
      {uuid:()=>id,monotonic:()=>mono,digest:async s=>{if(s==='owned')mono+=1000;return sha(s);}});
    await next.refresh();await next.start('run','owned');expect(delayed.port.create).not.toHaveBeenCalled();expect(delayed.records.size).toBe(0);
  });
  it('journal failure prevents potentially paid I/O',async()=>{
    const f=fixture();f.journal.setItem=()=>{throw Error('synthetic quota');};const session=await f.open();await session.refresh();await session.start('submit','owned');
    expect(f.port.create).not.toHaveBeenCalled();expect(session.canStart('submit')).toBe(false);expect(session.snapshot().status).toBe('error');
  });
  it('cancel uses the original ID and only displays confirmed cancellation',async()=>{
    const f=fixture(),session=await f.open();await session.refresh();await session.start('run','owned');await session.cancel();
    expect(f.port.cancel).toHaveBeenCalledWith({requestId:id});expect(session.snapshot().job?.state).toBe('CANCELLED');
  });
});
