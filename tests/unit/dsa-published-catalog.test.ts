import { describe, it, expect } from "vitest";
import { publishedDsaCatalogPage } from "../../apps/web/src/features/workspace/dsa-published-catalog";
const binding={slug:"owned-problem",revision:"dsa-001-v1",interface:"json-solve-v1",hashFormat:"dsa-public-artifact-v1",publicArtifactHash:"a".repeat(64)};
const publication=(locale:"en"|"vi"="en")=>({id:`owned-${locale}`,revision:2,publishedAtMs:1000,dependencies:[],kind:"challenge",locale,input:{format:"studio-dsa-bound-v1",kind:"challenge",track:"dsa",slug:"owned-problem",locale,binding,title:"Owned problem",difficulty:"Easy",rights:"Owned public fixture",outcome:"Solve the task",relatedIds:[]}});
const row=(data:unknown=publication(),id="challenge--owned-problem--en")=>({id,data});
describe("bounded published DSA discovery metadata",()=>{
 it("uses immutable version URL and preserves locale",()=>{
  expect(publishedDsaCatalogPage([row()],"en")).toEqual({invalid:false,items:[{key:"owned-en--2",title:"Owned problem",outcome:"Solve the task",href:"/published/owned-en--2?lang=en"}]});
  expect(publishedDsaCatalogPage([row(publication("vi"),"challenge--owned-problem--vi")],"vi").items[0]?.href).toBe("/published/owned-vi--2?lang=vi");
 });
 it("skips legacy rows without creating Practice links",()=>{
  expect(publishedDsaCatalogPage([row({input:{kind:"challenge",slug:"old"}})],"en")).toEqual({items:[],invalid:false});
 });
 it.each([
  row(publication(),"challenge--foreign--en"),
  row(publication("vi")),
  row({...publication(),locale:"vi"}),
  row({...publication(),revision:0}),
  row({...publication(),privateBank:[]}),
  row({...publication(),input:{...publication().input,binding:{...binding,slug:"foreign"}}}),
  row({...publication(),input:{...publication().input,format:"studio-dsa-bound-v2"}}),
  row(null),
 ])("hides invalid identity/version/private metadata with an invalid state",r=>{
  expect(publishedDsaCatalogPage([r],"en")).toEqual({items:[],invalid:true});
 });
 it("retains valid items alongside malformed entries",()=>{
  expect(publishedDsaCatalogPage([row(),row({...publication(),privateExtra:true})],"en")).toMatchObject({invalid:true,items:[{key:"owned-en--2"}]});
 });
 it("enforces20raw rows independently of accepted item count",()=>{
  expect(publishedDsaCatalogPage(Array.from({length:20},()=>row({input:{kind:"challenge"}})),"en").items).toEqual([]);
  expect(()=>publishedDsaCatalogPage(Array.from({length:21},()=>row()),"en")).toThrow("WINDOW_EXCEEDED");
 });
});
