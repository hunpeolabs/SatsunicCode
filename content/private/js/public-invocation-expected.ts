/** Independent literal expectations for PUBLIC90. No registry/driver/reference/property oracle import.
 * Helpers format declared answers only; they never run the implementation or callback factories. */
import type { Encoded, PublicObservation as E, PublicInvocation } from "../../original/js/public-invocation-schema";
const U: Encoded={kind:"undefined"};
const S=(value:null|boolean|number|string):Encoded=>({kind:"scalar",value});
const R=(handle:string):Encoded=>({kind:"ref",handle});
const A=(...items:Encoded[]):Encoded=>({kind:"array",items});
const O=(...entries:[string,Encoded][]):Encoded=>({kind:"object",entries:entries.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0)});
const control=(label:string,kind:"callable"|"object"|"iterator"|"promise"|"discard"="callable",phase:"setup"|"call"="setup"):E=>({tag:"control",label,phase,kind});
const ret=(label:string,value:Encoded,phase:"setup"|"call"="call"):E=>({tag:"return",label,phase,value});
const thr=(label:string,value:Encoded):E=>({tag:"throw",label,phase:"call",value});
const cb=(label:string,args:Encoded[],ordinal=0,time=0,receiver:Encoded|false=U):E=>({tag:"callback",label,args,ordinal,time,...(receiver===false?{}:{receiver})});
const check=(label:string):E=>({tag:"check",label,value:true});
const pending=(label="p"):E=>({tag:"promise",label,state:"pending",time:0});
const done=(time:number,value:Encoded,state:"fulfilled"|"rejected"="fulfilled"):E=>({tag:"promise",label:"p",state,time,value});
const it=(label:string,value:Encoded,done=false):E=>({tag:"iterator",label,value,done});
const proto=():E[]=>[{tag:"descriptor",label:"prototype",exists:true,enumerable:false,configurable:true,writable:true},check("only-named-prototype")];
const table: Record<string,E[]> = Object.create(null) as Record<string,E[]>;
function put(n:number,o:number,trace:E[]):void { const revision=n===434||n===443?2:1; const id=`dsa-${n}-v${revision}/public/${o}`; if(table[id]) throw Error("DUPLICATE_PUBLIC_EXPECTATION"); table[id]=trace; }
put(421,0,[control("make"),ret("r0",S("Hello World"))]);
put(421,1,[control("make"),ret("r0",S("Hello World"))]);
put(421,2,[control("make"),ret("r0",S("Hello World")),ret("r1",S("Hello World"))]);
put(422,0,[control("make"),ret("r0",S(-3)),ret("r1",S(-2)),ret("r2",S(-1))]);
put(422,1,[control("make-a"),control("make-b"),ret("r0",S(8)),ret("r1",S(9)),ret("r2",S(8))]);
put(422,2,[control("make"),ret("r0",S(0))]);
put(423,0,[control("make","object"),ret("r0",S(6)),ret("r1",S(5)),ret("r2",S(4))]);
put(423,1,[control("make","object"),ret("r0",S(-3)),ret("r1",S(-2))]);
put(423,2,[control("make","object"),ret("r0",S(7)),ret("r1",S(7))]);
put(424,0,[cb("fn",[S(3),S(0)]),cb("fn",[S(5),S(1)],1),ret("r0",A(S(3),S(4))),check("unchanged"),check("fresh")]);
put(424,1,[ret("r0",A()),check("unchanged"),check("fresh")]);
put(424,2,[cb("fn",[S(7),S(0)]),ret("r0",A(R("box"))),check("unchanged"),check("fresh")]);
put(425,0,[cb("fn",[S(4),S(0)]),cb("fn",[S(7),S(1)],1),cb("fn",[S(9),S(2)],2),ret("r0",A(S(7))),check("unchanged"),check("fresh")]);
put(425,1,[cb("fn",[S(1),S(0)]),cb("fn",[S(2),S(1)],1),ret("r0",A(S(1),S(2))),check("unchanged"),check("fresh")]);
put(425,2,[cb("fn",[S(1),S(0)]),cb("fn",[S(2),S(1)],1),ret("r0",A()),check("unchanged"),check("fresh")]);
put(426,0,[cb("fn",[S(10),S(2),S(0)]),cb("fn",[S(12),S(4),S(1)],1),ret("r0",S(17)),check("unchanged")]);
put(426,1,[ret("r0",R("seed")),check("unchanged")]);
put(426,2,[cb("fn",[S(1),S(3),S(0)]),cb("fn",[S(3),S(5),S(1)],1),ret("r0",S(15)),check("unchanged")]);
put(427,0,[control("make"),cb("double",[S(4)],0,0,false),cb("add",[S(8)],0,0,false),ret("r0",S(11))]);
put(427,1,[control("make"),ret("r0",R("box"))]);
put(427,2,[control("make"),cb("fn",[S(-6)],0,0,false),ret("r0",S(6))]);
put(428,0,[control("make"),cb("fn",[S(2),S(6)]),ret("r0",S(8)),ret("r1",U)]);
put(428,1,[control("make"),cb("fn",[]),thr("r0",R("e")),ret("r1",U)]);
put(428,2,[control("make"),cb("fn",[]),ret("r0",U),ret("r1",U)]);
put(429,0,[control("make"),cb("fn",[S(1)]),ret("r0",S("number")),cb("fn",[S("1")],1),ret("r1",S("string")),ret("r2",S("number"))]);
put(429,1,[control("make"),cb("fn",[S(3)]),ret("r0",O(["n",S(3)])),ret("r1",R("a"))]);
put(429,2,[control("make"),cb("fn",[S(null)]),thr("r0",R("e")),cb("fn",[S(null)],1),thr("r1",R("e"))]);
put(430,0,[control("make"),control("prefix"),cb("fn",[S(2),S(4)]),ret("r0",S(6)),cb("fn",[S(2),S(7)],1),ret("r1",S(9))]);
put(430,1,[control("make"),cb("fn",[]),ret("r0",S(0))]);
put(430,2,[control("make"),control("empty-a","callable","call"),control("prefix","callable","call"),control("empty-b","callable","call"),cb("fn",[S(3),S(5)]),ret("r0",S(8))]);
// Time schedules are hand-derived; no scheduler/reference simulation is shared.
put(431,0,[control("p","promise"),pending(),check("pending-at3"),done(4,U)]);
put(431,1,[control("p","promise"),pending(),check("initial-pending"),check("microtask-pending"),done(0,U)]);
put(431,2,[control("p","promise"),pending(),done(8,U)]);
put(432,0,[control("make"),cb("fn",[]),control("p","promise","call"),pending(),done(4,S(7))]);
put(432,1,[control("make"),cb("fn",[]),control("p","promise","call"),pending(),done(5,S("Time Limit Exceeded"),"rejected")]);
put(432,2,[control("make"),cb("fn",[]),control("p","promise","call"),pending(),done(0,S(9))]);
put(433,0,[cb("t0",[]),cb("t1",[]),control("p","promise","call"),pending(),cb("t2",[],0,3),done(9,A(S(10),S(11),S(12)))]);
put(433,1,[cb("t0",[]),cb("t1",[]),control("p","promise","call"),pending(),done(2,R("e"),"rejected")]);
put(433,2,[control("p","promise","call"),pending(),done(0,A())]);
put(434,0,[control("new-c","object"),ret("r0",S(false)),ret("r1",S(8)),ret("r2",S(-1))]);
put(434,1,[control("new-c","object"),ret("r0",S(false)),ret("r1",S(0))]);
put(434,2,[control("new-c","object"),ret("initial-set",S(false),"setup"),ret("r0",S(true))]);
put(435,0,[control("make"),ret("r0",U),ret("r1",U),cb("fn",[S(2)],0,7)]);
put(435,1,[control("make"),ret("r0",U),cb("fn",[],0,3),ret("r1",U),cb("fn",[],1,6)]);
put(435,2,[control("make"),ret("r0",U),check("initial-zero"),check("microtask-zero"),cb("fn",[],0,0)]);
put(436,0,[control("make"),cb("fn",[S(1)]),ret("r0",U),ret("r1",U),ret("r2",U),cb("fn",[S(3)],1,5)]);
put(436,1,[control("make"),cb("fn",[]),ret("r0",U),ret("r1",U),cb("fn",[],1,4),ret("r2",U),cb("fn",[],2,8)]);
put(436,2,[control("make"),cb("fn",[]),ret("r0",U),cb("fn",[],1,7),ret("r1",U)]);
for(const [o,result] of [[0,true],[1,false],[2,false]] as const)
 put(437,o,[ret("r0",S(result)),check("left-unchanged"),check("right-unchanged")]);
put(438,0,[ret("r0",S('{"z":2,"a":1}')),check("unchanged")]);
put(438,1,[ret("r0",S("[false,null,3]")),check("unchanged")]);
put(438,2,[ret("r0",S('"\\n"')),check("unchanged")]);
put(439,0,[ret("r0",A(A(S("Z.x"),S("_"),S("a")),A(S(4),S(2),S(1)),A(S(""),S(""),S(3)))),check("unchanged")]);
put(439,1,[ret("r0",A(A(),A(),A())),check("unchanged")]);
put(439,2,[ret("r0",A(A(S("a"),S("b")),A(S(""),S("")),A(S(""),S(2)))),check("unchanged")]);
put(440,0,[ret("r0",O(["a",A(S(2),S(7))])),check("left-unchanged"),check("right-unchanged")]);
put(440,1,[ret("r0",O(["1",A(S(2),S(4))])),check("left-unchanged"),check("right-unchanged")]);
put(440,2,[ret("r0",A(S(null),A())),check("left-unchanged"),check("right-unchanged")]);
put(441,0,[ret("r0",A(A(S(2),S(4)),A(S(6),S(8)),A(S(10)))),check("unchanged"),check("fresh")]);
put(441,1,[ret("r0",A()),check("unchanged"),check("fresh")]);
put(441,2,[ret("r0",A(A(R("box")))),check("unchanged"),check("fresh")]);
put(442,0,[ret("r0",A(S(1),S(2),R("inner"),S(4))),check("unchanged"),check("fresh")]);
put(442,1,[ret("r0",A(R("i0"),R("i1"))),check("unchanged"),check("fresh")]);
put(442,2,[ret("r0",A(R("box"),S(2))),check("unchanged"),check("fresh")]);
for(const [o,result] of [[0,S(0)],[1,S(-1)],[2,U]] as const)
 put(443,o,[control("install","discard"),ret("r0",result),...proto()]);
put(444,0,[control("install","discard"),cb("fn",[S(2),S(0)]),cb("fn",[S(3),S(1)],1),cb("fn",[S(4),S(2)],2),ret("r0",O(["0",A(S(2),S(4))],["1",A(S(3))])),check("unchanged"),check("null-proto"),...proto()]);
put(444,1,[control("install","discard"),cb("fn",[R("box"),S(0)]),ret("r0",O(["__proto__",A(R("box"))])),check("unchanged"),check("null-proto"),...proto()]);
put(444,2,[control("install","discard"),ret("r0",O()),check("unchanged"),check("null-proto"),...proto()]);
put(445,0,[ret("r0",S(true))]); put(445,1,[ret("r0",S(true))]); put(445,2,[ret("r0",S(false))]);
put(446,0,[control("install","discard"),cb("fn",[],0,0,R("box")),ret("r0",R("box")),check("unchanged"),...proto()]);
put(446,1,[control("install","discard"),cb("fn",[],0,0,S(null)),ret("r0",S(null)),...proto()]);
put(446,2,[control("install","discard"),cb("fn",[S(1),S(2)],0,0,S(7)),thr("r0",R("e")),...proto()]);
const emitterSetup=():E[]=>[control("new-em","object"),control("subscription-a","object"),control("subscription-b","object"),check("distinct-subscriptions")];
put(447,0,[...emitterSetup(),control("remove","discard","call"),cb("listener-a",[]),ret("r0",A(S("shared")))]);
put(447,1,[...emitterSetup(),cb("listener-a",[]),control("added-c","object","call"),cb("listener-b",[]),ret("r0",A(S("A"),S("B"))),cb("listener-a",[],1),cb("listener-c",[]),ret("r1",A(S("A"),S("C")))]);
put(447,2,[...emitterSetup(),cb("listener-a",[]),thr("r0",R("e"))]);
put(448,0,[control("new-a","object"),ret("r0",S(5)),ret("r1",S("[2,-1,4]"))]);
put(448,1,[control("new-a","object"),ret("r0",S(0)),ret("r1",S("[]"))]);
put(448,2,[control("new-a","object"),ret("r0",S(3))]);
put(449,0,[control("make","iterator"),...[0,1,1,2,3,5,8].map((v,i)=>it(`r${i}`,S(v)))]);
put(449,1,[control("make-a","iterator"),control("make-b","iterator"),it("r0",S(0)),it("r1",S(1)),it("r2",S(0))]);
put(449,2,[control("make","iterator"),it("r0",S("stop"),true),it("r1",U,true)]);
put(450,0,[control("make","iterator"),it("r0",S(1)),it("r1",S(2)),it("r2",S(3)),it("r3",S(4)),it("r4",U,true)]);
put(450,1,[control("make","iterator"),it("r0",S(1)),it("r1",S(9))]);
put(450,2,[control("make","iterator"),it("r0",U,true)]);
// Independently declared callback outcomes, NOT reference output or a shared factory model.
// Entries are literal callback answers in invocation order. Native Promise is a measured brand;
// the callback's later settlement is observed separately through the public wrapper/pool.
type Outcome={outcome:"return"|"throw";value:Encoded}|{outcome:"promise"};
const answer=(value:Encoded):Outcome=>({outcome:"return",value});
const thrown:Outcome={outcome:"throw",value:R("e")}, nativePromise:Outcome={outcome:"promise"};
const answers:Record<string,Outcome[]>={
 "424/0":[answer(S(3)),answer(S(4))],"424/2":[answer(R("box"))],
 "425/0":[answer(S(0)),answer(S(1)),answer(S(0))],"425/1":[answer(A()),answer(A())],"425/2":[answer(U),answer(U)],
 "426/0":[answer(S(12)),answer(S(17))],"426/2":[answer(S(3)),answer(S(15))],
 "427/0":[answer(S(8)),answer(S(11))],"427/2":[answer(S(6))],
 "428/0":[answer(S(8))],"428/1":[thrown],"428/2":[answer(U)],
 "429/0":[answer(S("number")),answer(S("string"))],"429/1":[answer(O(["n",S(3)]))],"429/2":[thrown,thrown],
 "430/0":[answer(S(6)),answer(S(9))],"430/1":[answer(S(0))],"430/2":[answer(S(8))],
 "432/0":[nativePromise],"432/1":[nativePromise],"432/2":[nativePromise],
 "433/0":[nativePromise,nativePromise,nativePromise],"433/1":[nativePromise,nativePromise],
 "435/0":[answer(U)],"435/1":[answer(U),answer(U)],"435/2":[answer(U)],
 "436/0":[answer(U),answer(U)],"436/1":[answer(U),answer(U),answer(U)],"436/2":[answer(U),answer(U)],
 "444/0":[answer(S("0")),answer(S("1")),answer(S("0"))],"444/1":[answer(S("__proto__"))],
 "446/0":[answer(R("box"))],"446/1":[answer(S(null))],"446/2":[thrown],
 "447/0":[answer(S("shared"))],"447/1":[answer(S("A")),answer(S("B")),answer(S("A")),answer(S("C"))],"447/2":[thrown],
};
for(const [id,trace] of Object.entries(table)){
 const match=/^dsa-(\d+)-v[12]\/public\/(\d)$/.exec(id);if(!match)throw Error("INVALID_EXPECTATION_ID");
 const outcomes=answers[`${match[1]}/${match[2]}`]??[];let at=0;const full:E[]=[];
 for(let i=0;i<trace.length;i++){
  const event=trace[i]!;full.push(event);if(event.tag!=="callback")continue;
  const outcome=outcomes[at++];if(!outcome)throw Error("MISSING_LITERAL_CALLBACK_EXPECTATION");
  // A's stated unsubscribe/subscribe body runs between callback entry and completion.
  if(trace[i+1]?.tag==="control"&&trace[i+1]?.label==="added-c")full.push(trace[++i]!);
  full.push({tag:"callback-result",label:event.label,ordinal:event.ordinal,time:event.time,...outcome});
 }
 if(at!==outcomes.length)throw Error("UNUSED_LITERAL_CALLBACK_EXPECTATION");table[id]=full;
}
if(Object.keys(table).length!==90) throw Error("INCOMPLETE_PUBLIC_NATIVE_EXPECTATIONS");
export function expectedPublicInvocation(record: Pick<PublicInvocation,"caseId">): E[] {
 const expected=table[record.caseId]; if(!expected) throw Error("UNKNOWN_PUBLIC_NATIVE_EXPECTATION");
 return structuredClone(expected);
}
