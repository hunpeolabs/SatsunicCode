/** Trusted private driver factory. Root retains the returned handle; no expected values are supplied.
 * Candidate code is never evaluated here. The private driver source must come from an immutable hash-bound image registry.
 * Main-realm native inputs preserve instanceof, receiver, descriptor and iterator semantics.
 */
function createNativePrivateObserver(program) {
  'use strict';
  const O=Object,A=Array,F=Function,N=Number,T=String,B=Boolean,D=Date,P=Promise,M=Map,S=Set,
    WM=WeakMap,WS=WeakSet,RE=RegExp,E=Error,TE=TypeError,BI=BigInt,J=JSON,MA=Math,U8=TextEncoder;
  const apply=Reflect.apply,ownKeys=Reflect.ownKeys,getPrototype=O.getPrototypeOf,descriptor=O.getOwnPropertyDescriptor,
    descriptors=O.getOwnPropertyDescriptors,define=O.defineProperty,freeze=O.freeze,setPrototype=O.setPrototypeOf,
    nativeThen=P.prototype.then,nativeTask=setTimeout.bind(globalThis),clone=structuredClone.bind(globalThis);
  const slug=program.binding.slug;
  let now=0;
  define(D,'now',{value:()=>now,writable:false,configurable:false});
  const allowed=slug==='array-prototype-last'?[A.prototype,'last']:slug==='group-by'?[A.prototype,'groupBy']:
    slug==='call-function-with-custom-context'?[F.prototype,'callWithContext']:undefined;
  const seen=new S(),audits=[];
  for(const c of [O,A,F,N,T,B,D,P,M,S,WM,WS,RE,E,TE,BI,U8]){
    let prototype=c.prototype;
    while(prototype&&!seen.has(prototype)){
      seen.add(prototype);
      if(allowed&&prototype===allowed[0]){
        for(const k of ownKeys(prototype)){if(k===allowed[1])continue;const d=descriptor(prototype,k);
          define(prototype,k,{...d,configurable:false,...(O.hasOwn(d,'value')?{writable:false}:{})});}
      }else freeze(prototype);
      const p=prototype,before=descriptors(p),ks=ownKeys(p),parent=getPrototype(p);
      const relevant=k=>!allowed||p!==allowed[0]||k!==allowed[1];
      audits.push(()=>getPrototype(p)===parent&&ownKeys(p).filter(relevant).length===ks.filter(relevant).length&&
        ks.filter(relevant).every((k,i)=>{const d=descriptor(p,k),b=descriptor(before,k).value;
          return ownKeys(p).filter(relevant)[i]===k&&!!d&&d.value===b.value&&d.get===b.get&&d.set===b.set&&
            d.enumerable===b.enumerable&&d.configurable===b.configurable&&d.writable===b.writable;}));
      prototype=getPrototype(prototype);
    }
    freeze(c);
  }
  for(const it of [[][Symbol.iterator](),new M().entries(),new S().values()]){let p=getPrototype(it);while(p){freeze(p);p=getPrototype(p);}}
  freeze(J);freeze(MA);freeze(Reflect);
  let sequence=0,registeredTimers=0,finished=false,faulted=false,resultText,started=false,observationFailure,disposed=false;
  const timers=new M(),brands=[];
  const fault=()=>{faulted=true;throw new E('NATIVE_PRIVATE_OBSERVER_REJECTED');};
  const wellFormed=text=>{for(let i=0;i<text.length;i++){const c=text.charCodeAt(i);if(c>=0xd800&&c<=0xdbff){const n=text.charCodeAt(++i);if(!(n>=0xdc00&&n<=0xdfff))return false;}else if(c>=0xdc00&&c<=0xdfff)return false;}return true;};
  const copyPlain=(root,encode=false)=>{let nodes=0;const active=new S();
    const visit=(v,depth)=>{if(++nodes>12000||depth>30)fault();
      if(v===undefined){if(!encode)fault();return {kind:'undefined'};}
      if(v===null||typeof v==='boolean'||typeof v==='string'||typeof v==='number'){
        if((typeof v==='string'&&(!wellFormed(v)||v.length>65536))||(typeof v==='number'&&!N.isSafeInteger(v)))fault();
        return encode?{kind:'scalar',value:v}:v;}
      if(!v||typeof v!=='object'||active.has(v))fault();active.add(v);const ds=descriptors(v),ks=ownKeys(v),isArray=A.isArray(v);
      if(ks.length>12001||ks.some(k=>typeof k!=='string')||(!isArray&&getPrototype(v)!==null&&getPrototype(v)!==O.prototype))fault();
      let out;
      if(isArray){if(v.length>12000||ks.length!==v.length+1||ks.some(k=>k!=='length'&&(!/^(0|[1-9][0-9]*)$/.test(k)||N(k)>=v.length)))fault();
        const items=[];setPrototype(items,null);for(let i=0;i<v.length;i++){const d=ds[T(i)];if(!d||!O.hasOwn(d,'value')||!d.enumerable)fault();define(items,T(i),{value:visit(d.value,depth+1),enumerable:true,writable:true,configurable:true});}
        out=encode?{kind:'array',items}:items;
      }else{const entries=[],object=O.create(null);setPrototype(entries,null);
        for(const k of ks){const d=ds[k];if(!O.hasOwn(d,'value')||!d.enumerable)fault();const child=visit(d.value,depth+1);
          if(encode){const pair=[k,child];setPrototype(pair,null);define(entries,T(entries.length),{value:pair,enumerable:true,writable:true,configurable:true});}else define(object,k,{value:child,enumerable:true,writable:true,configurable:true});}
        out=encode?{kind:'object',entries}:object;}
      if(encode)setPrototype(out,null);active.delete(v);return out;};return visit(root,0);};
  const setTimer=(fn,delay=0)=>{if(typeof fn!=='function'||!N.isInteger(delay)||delay<0||delay>1000||++registeredTimers>256||timers.size>=64)fault();
    const id=++sequence;timers.set(id,{fn,time:now+delay,sequence:id});return id;};
  const clearTimer=id=>timers.delete(id);
  const checkpoint=async()=>{await new P(resolve=>nativeTask(resolve,0));if(observationFailure)fault();};
  const clock={get now(){return now;},get activeTimers(){return timers.size;},setTimeout:setTimer,clearTimeout:clearTimer,checkpoint,
    reportObservationFailure(error){observationFailure=error;faulted=true;},
    async advanceTo(time){if(!N.isInteger(time)||time<now||time>10000)fault();await checkpoint();
      for(;;){const next=[...timers].filter(([,t])=>t.time<=time).sort((a,b)=>a[1].time-b[1].time||a[1].sequence-b[1].sequence)[0];
        if(!next)break;timers.delete(next[0]);now=next[1].time;next[1].fn();await checkpoint();}now=time;},
  };
  define(globalThis,'setTimeout',{value:setTimer,writable:false,configurable:false});
  define(globalThis,'clearTimeout',{value:clearTimer,writable:false,configurable:false});
  const VirtualDate=D;
  define(globalThis,'Date',{value:VirtualDate,writable:false,configurable:false});
  define(globalThis,'performance',{value:freeze({now:()=>now}),writable:false,configurable:false});
  const env=freeze({clock,realm:freeze({Array:A,Function:F,Object:O,Number:N,String:T,Boolean:B,TypeError:TE,Date:VirtualDate,
    makeArray:()=>[],makeFunction:()=>function(){'use strict';return {receiver:this,args:A.from(arguments)};},makeSumFunction:()=>((a,b)=>a+b)}),
    errorA:freeze({fixture:'error-a'}),errorB:freeze({fixture:'error-b'}),receiverA:freeze({fixture:'receiver-a'}),receiverB:freeze({fixture:'receiver-b'})});
  const returned=(label,value)=>({tag:value===undefined?'undefined':'return',label,...(value===undefined?{}:{value:copyPlain(value,true)})});
  const identity=(label,value)=>({tag:'identity',label,value});
  const state=(label,value)=>({tag:'state',label,value});
  const callback=(label,value)=>({tag:'callback',label,value});
  const thrown=(label,value)=>({tag:'throw',label,value});
  const observationLog=()=>{const out=[];define(out,'push',{value:function(...items){if(this.length+items.length>12000)fault();
    for(const item of items){if(item.tag==='callback'&&++callbackCount>128)fault();A.prototype.push.call(this,item);}return this.length;},writable:false,configurable:false});return out;};
  let callbackCount=0;
  const normalizePromisePayloads=observations=>observations.map(item=>item.tag==='promise'&&O.hasOwn(item.value??{},'value')?
    {...item,value:{...item.value,value:copyPlain(item.value.value,true)}}:item);
  const trackPromise=async(promise,clock,out,label,encode=value=>value)=>{
    // Native brand checks defer to the root CDP channel before any complete result is available.
    brands.push({value:promise,expected:'promise'});if(brands.length>64)fault();
    out.push({tag:'promise',label,value:{state:'pending',time:now}});
    const observed=apply(nativeThen,promise,[value=>out.push({tag:'promise',label,value:{state:'fulfilled',time:now,...(value===undefined?{undefined:true}:{value:encode(value)})}}),
      value=>out.push({tag:'promise',label,value:{state:'rejected',time:now,value:encode(value)}})]);
    apply(nativeThen,observed,[undefined,error=>clock.reportObservationFailure(error)]);
  };
  // Fixed trusted image driver only. Captured lexical intrinsics/helpers cannot be replaced by candidate globals.
  const driver=new F('Object','Array','Function','Number','String','Boolean','Date','Promise','Map','Set','Reflect','JSON','Math','BigInt','structuredClone',
    'returned','identity','state','callback','thrown','observationLog','normalizePromisePayloads','trackPromise',
    '"use strict"; return '+program.driverFactory)(O,A,F,N,T,B,VirtualDate,P,M,S,Reflect,J,MA,BI,clone,returned,identity,state,callback,thrown,observationLog,normalizePromisePayloads,trackPromise);
  // Independent descriptor/identity guards cover the published immutable-input contracts.
  // They do not rely on the driver's JSON.stringify comparisons, which ignore extra/accessor properties.
  const immutableInputs=new S(['apply-transform-over-each-element-in-array','filter-elements-from-array','array-reduce-transformation',
    'json-deep-equal','convert-object-to-json-string','array-of-objects-to-matrix','differences-between-two-objects','chunk-array','flatten-deeply-nested-array']);
  const inputAudits=[];
  const snapshot=root=>{const seen=new S(),saved=[],queue=[root];while(queue.length){const value=queue.pop();if(!value||typeof value!=='object'||seen.has(value))continue;
    seen.add(value);if(seen.size>2048)fault();const ds=descriptors(value),ks=ownKeys(value);saved.push({value,ds,ks,proto:getPrototype(value)});
    for(const k of ks){const d=descriptor(ds,k).value;if(!O.hasOwn(d,'value'))fault();queue.push(d.value);}}
    return ()=>saved.every(s=>getPrototype(s.value)===s.proto&&ownKeys(s.value).length===s.ks.length&&s.ks.every((k,i)=>{
      const a=descriptor(s.ds,k).value,b=descriptor(s.value,k);return ownKeys(s.value)[i]===k&&!!b&&a.value===b.value&&a.get===b.get&&a.set===b.set&&
        a.enumerable===b.enumerable&&a.configurable===b.configurable&&a.writable===b.writable;}));};
  const execute=async(exports,scenario)=>{
    let selected=exports;
    if(immutableInputs.has(slug)){
      selected=O.create(null);for(const key of ownKeys(exports)){const fn=exports[key];if(typeof fn!=='function')continue;
        define(selected,key,{value:function(...args){for(const value of args){if(value&&typeof value==='object'){const audit=snapshot(value);inputAudits.push(audit);}}
          const result=apply(fn,this===selected?exports:this,args);if(!inputAudits.every(audit=>audit()))fault();return result;}});}
    }
    if(slug==='generate-fibonacci-sequence'||slug==='nested-array-generator'){
      const name=slug==='generate-fibonacci-sequence'?'fibonacci':'inorderTraversal',fn=exports[name];
      selected=O.create(null);define(selected,name,{value:function(...args){const value=apply(fn,this,args);brands.push({value,expected:'generator'});if(brands.length>64)fault();return value;}});
    }
    const observations=await driver(selected,clone(scenario),env);await checkpoint();
    if(faulted||observationFailure||!audits.every(audit=>audit())||!inputAudits.every(audit=>audit()))fault();
    const normalized=normalizePromisePayloads(observations);
    if(allowed)normalized.push(identity('onlyNamedPrototypeChanged',true));
    const safe=copyPlain(normalized),text=J.stringify(safe);
    if(!audits.every(audit=>audit())||!inputAudits.every(audit=>audit())||new U8().encode(text).byteLength>65536)fault();
    return text;
  };
  return freeze({
    start(exports,scenario){if(started)fault();started=true;const running=execute(exports,scenario);
      apply(nativeThen,running,[text=>{resultText=text;finished=true;disposed=true;timers.clear();},()=>{faulted=true;finished=true;disposed=true;timers.clear();}]);},
    state(){return {finished:finished&&brands.length===0,faulted,brandExpected:brands[0]?.expected??null};},
    brandTarget(){if(!brands.length)fault();return brands[0].value;},
    confirmBrand(){if(!brands.length)fault();brands.shift();},
    result(){if(!finished||faulted||brands.length||!disposed)fault();return resultText;},
  });
}
