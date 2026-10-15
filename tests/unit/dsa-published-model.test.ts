import {describe,it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {verifiedPublishedDsa} from '../../apps/web/src/features/workspace/dsa-published-model';
import artifacts from '../../functions/src/execution/public-artifacts.generated.json';
import {parseDsaPublicArtifact,hashPublicArtifact} from '../../packages/contracts/src/dsa-public';
const digest=async (bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
async function fixture(index=0){
  const artifact=parseDsaPublicArtifact(artifacts.artifacts[index]);
  const binding={slug:artifact.slug,revision:artifact.revision,interface:artifact.interface,
    hashFormat:'dsa-public-artifact-v1',publicArtifactHash:await hashPublicArtifact(artifact,digest)};
  const publication=(locale:'en'|'vi')=>({id:`ui-${locale}`,revision:1,publishedAtMs:locale==='en'?1000:2000,dependencies:[],input:{format:'studio-dsa-bound-v1',kind:'challenge',track:'dsa',slug:artifact.slug,locale,binding,title:artifact.title[locale],difficulty:artifact.difficulty,rights:'Owned public fixture',outcome:'Solve the task',relatedIds:[]}});
  return {schemaVersion:'dsa-published-reader-v1',state:'PUBLISHED',pair:{format:'dsa-publication-pair-v1',binding,versions:{en:'ui-en--1',vi:'ui-vi--1'},publishedAtMs:2000},en:publication('en'),vi:publication('vi'),publicArtifact:artifact};
}
describe('published browser boundary: public inert data only',()=>{
  it.each([0,420])('accepts exact JSON/native artifact with request and locale version bound %i',async index=>{
    const r=await fixture(index);expect((await verifiedPublishedDsa(r,{slug:r.pair.binding.slug,revision:r.pair.binding.revision},'ui-vi--1',digest)).state).toBe('PUBLISHED');
  });
  it('rejects foreign slug/revision/version even with a valid artifact',async()=>{
    const r=await fixture();
    await expect(verifiedPublishedDsa(r,{slug:'another-slug'},undefined,digest)).rejects.toThrow('FOREIGN');
    await expect(verifiedPublishedDsa(r,{slug:r.pair.binding.slug,revision:'dsa-001-v999'},undefined,digest)).rejects.toThrow('FOREIGN');
    await expect(verifiedPublishedDsa(r,{slug:r.pair.binding.slug},'another--1',digest)).rejects.toThrow('FOREIGN');
  });
  it('rejects modified artifact bytes and cross-locale metadata before display',async()=>{
    const r=await fixture(),input={slug:r.pair.binding.slug};
    await expect(verifiedPublishedDsa({...r,publicArtifact:{...r.publicArtifact,statement:{en:'Changed',vi:'Changed'}}},input,undefined,digest)).rejects.toThrow();
    await expect(verifiedPublishedDsa({...r,vi:r.en},input,undefined,digest)).rejects.toThrow();
  });
  it('preserves absence/unknown/unavailable distinctly and rejects private extras',async()=>{
    for(const state of ['ABSENT','UNKNOWN_REVISION','INVALID','UNAVAILABLE'])expect((await verifiedPublishedDsa({schemaVersion:'dsa-published-reader-v1',state},{slug:'owned-fixture'},undefined,digest)).state).toBe(state);
    await expect(verifiedPublishedDsa({schemaVersion:'dsa-published-reader-v1',state:'ABSENT',privateBank:[]},{slug:'owned-fixture'},undefined,digest)).rejects.toThrow();
  });
});
