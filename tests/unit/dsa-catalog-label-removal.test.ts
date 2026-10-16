import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement, type ReactNode } from "react";
import type { PublishedDsaCatalogItem } from "../../apps/web/src/features/workspace/dsa-published-catalog";
type Page={locale:"en"|"vi";items:PublishedDsaCatalogItem[];more:boolean;invalid:boolean;busy:boolean;failed:boolean;cursor?:string};
const fixture=vi.hoisted(()=>({locale:"en" as "en"|"vi",page:undefined as Page|undefined,reads:0}));
vi.mock("react",async()=>{const actual=await vi.importActual<typeof import("react")>("react");return {...actual,useEffect:()=>{},useState:()=>[fixture.reads++===0?fixture.page:0,()=>{}]};});
vi.mock("../../apps/web/src/firebase",()=>({litePublicDb:{}}));
vi.mock("../../apps/web/src/i18n",()=>({useLanguage:()=>({locale:fixture.locale,t:(v:{en:string;vi:string})=>v[fixture.locale]}),text:(vi:string,en:string)=>({vi,en})}));
vi.mock("../../apps/web/src/components/NavigationLink",async()=>{const {createElement}=await import("react");return {NavigationLink:({to,children,...rest}:{to:string;children?:ReactNode;className?:string})=>createElement("a",{href:to,...rest},children)};});
import Catalog from "../../apps/web/src/features/workspace/PublishedDsaCatalogLinks";
const item={key:"owned-en--2",title:"Owned problem",outcome:"Solve this task",href:"/published/owned-en--2?lang=en"};
function render(locale:"en"|"vi",state:Partial<Omit<Page,"locale">>|undefined){fixture.locale=locale;fixture.reads=0;fixture.page=state===undefined?undefined:{locale,items:[],more:false,invalid:false,busy:false,failed:false,...state};return renderToStaticMarkup(createElement(Catalog));}
describe.each(["en","vi"] as const)("catalog label removal %s",locale=>{
 it("retains actual navigation without removed heading or named group",()=>{const html=render(locale,{items:[item]});expect(html).toContain(item.href);expect(html).toContain(item.title);expect(html).not.toMatch(/<h2|<section|aria-label=|Published DSA problems|Bài DSA đã xuất bản/);});
 it("omits settled empty wrapper and placeholder",()=>{expect(render(locale,{})).toBe("");});
 it("retains loading announcement",()=>{expect(render(locale,undefined)).toContain(locale==="en"?"Loading published problems":"Đang tải danh sách bài");});
 it("retains read failure and retry",()=>{const html=render(locale,{failed:true});expect(html).toContain(locale==="en"?"Published problems could not be loaded":"Chưa tải được danh sách bài");expect(html).toContain(locale==="en"?"Retry":"Thử lại");});
 it("retains invalid-data disclosure without falsely declaring empty",()=>{const html=render(locale,{invalid:true});expect(html).toContain(locale==="en"?"Some problems could not be verified":"Một số bài chưa xác minh");expect(html).not.toContain("No DSA problems have been published");});
 it("preserves pagination even when a raw page has no accepted items",()=>{const html=render(locale,{more:true});expect(html).toContain(locale==="en"?"More problems":"Xem thêm bài");expect(html).toContain("<button");});
 it("keeps prior links during next-page failure",()=>{const html=render(locale,{items:[item],failed:true,more:true,cursor:"owned"});expect(html).toContain(item.href);expect(html).toContain(locale==="en"?"Retry":"Thử lại");});
 it("keeps pagination disabled while loading",()=>{expect(render(locale,{items:[item],busy:true,more:true})).toMatch(/<button[^>]*disabled/);});
});
