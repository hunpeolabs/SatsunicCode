import { useState } from "react";
import { useSession } from "../session";
import type { StudioCapabilities } from "../../../../packages/domain/src/studio-management";
import StudioCommunity from "../studio/StudioCommunity";
import { useWords } from "../studio/ui";
import { useResource, ResourceState, Tabs } from "../studio/components/Management";
export default function CommunityModeration() { const user=useSession(); return <section className="narrow studio-public">{user&&!user.isAnonymous?<ModerationGate key={user.uid}/>:<p>Đăng nhập / Sign in</p>}</section>; }
function ModerationGate() { const {w}=useWords(),r=useResource<StudioCapabilities>("getStudioCapabilities",{}),[tab,setTab]=useState("community"); const g=r.value?.management;return <><ResourceState error={r.error} loading={!r.value} reload={r.reload}/>{g&&<><Tabs value={tab} onChange={setTab} tabs={[...(g.permissions.includes("community")?[["community",w("Cộng đồng","Community")] as [string,string]]:[]),...(g.permissions.includes("salary")?[["salary",w("Thu nhập","Compensation")] as [string,string]]:[])]}/>{tab==="salary"&&g.permissions.includes("salary")?<StudioCommunity salary/>:g.permissions.includes("community")?<StudioCommunity/>:<p>{w("Bạn chưa có quyền duyệt mục này.","You do not have moderation access.")}</p>}</>}</>; }
