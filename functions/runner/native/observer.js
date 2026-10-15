/** Root installs this in a fresh observer frame BEFORE loading candidate code.
 * The returned object is retained only as a CDP remote handle, never a global/binding.
 * This is not containment by itself: pinned Chromium sandbox + root pipe qualification is mandatory. */
function createNativeObserver(realm, rawProgram) {
  'use strict';
  const O=Object,A=Array,M=Map,S=Set,P=Promise,N=Number,T=String,E=Error,U8=TextEncoder;
  const apply=Reflect.apply,construct=Reflect.construct,get=Reflect.get,keys=Reflect.ownKeys,
    descriptor=O.getOwnPropertyDescriptor,descriptors=O.getOwnPropertyDescriptors,
    getPrototype=O.getPrototypeOf,define=O.defineProperty,freeze=O.freeze,
    stringify=JSON.stringify,parse=JSON.parse,then=P.prototype.then;
  const taskTimer=setTimeout;
  // Freeze observer intrinsics, not the learner's prototypes (three tasks intentionally install methods).
  const lock=object=>{while(object){freeze(object);object=getPrototype(object);}};
  for(const ctor of [O,A,M,S,P,N,T,E,TypeError,Boolean,Date,RegExp,WeakMap,WeakSet,U8]){lock(ctor.prototype);freeze(ctor);}
  for(const value of [[][Symbol.iterator](),new M().entries(),new S().values()])lock(getPrototype(value));
  const candidateWindow=realm;
  realm=freeze({Array:realm.Array,Function:realm.Function,Object:realm.Object,Number:realm.Number,
    String:realm.String,Boolean:realm.Boolean,Date:realm.Date,TypeError:realm.TypeError});
  const program=parse(stringify(rawProgram));
  const deepFreeze=value=>{if(value&&typeof value==='object'){for(const k of keys(value))deepFreeze(value[k]);freeze(value);}return value;};
  deepFreeze(program);
  let faulted=false,finished=false,resultText,brandValue,brandExpected,brandResolve,started=false,disposed=false;
  class ObserverFailure extends E {}
  freeze(ObserverFailure.prototype);freeze(ObserverFailure);
  const fault=()=>{faulted=true;throw new ObserverFailure('NATIVE_OBSERVER_REJECTED');};
  const snapshots=(root,allowed,allowedKey)=>{
    const seen=new S(),saved=[],queue=[root];
    while(queue.length){const v=queue.pop();if(!v||typeof v!=='object'||seen.has(v))continue;
      seen.add(v);if(seen.size>2048)fault();const ds=descriptors(v),ks=keys(v);saved.push({v,ds,ks,proto:getPrototype(v)});
      for(const k of ks){const d=descriptor(ds,k).value;if(!O.hasOwn(d,'value'))fault();queue.push(d.value);}}
    return ()=>saved.every(s=>getPrototype(s.v)===s.proto&&
      keys(s.v).filter(k=>s.v!==allowed||k!==allowedKey).length===s.ks.filter(k=>s.v!==allowed||k!==allowedKey).length&&
      s.ks.filter(k=>s.v!==allowed||k!==allowedKey).every((k,i)=>{
        if(keys(s.v).filter(k=>s.v!==allowed||k!==allowedKey)[i]!==k)return false;
        const a=descriptor(s.ds,k).value,b=descriptor(s.v,k);
        return !!b&&O.hasOwn(b,'value')&&a.value===b.value&&a.enumerable===b.enumerable&&a.configurable===b.configurable&&a.writable===b.writable;
      }));
  };
  const target=program.binding.slug==='array-prototype-last'?[realm.Array.prototype,'last']:
    program.binding.slug==='group-by'?[realm.Array.prototype,'groupBy']:
    program.binding.slug==='call-function-with-custom-context'?[realm.Function.prototype,'callWithContext']:undefined;
  const protoAudits=[];
  if(target){const seen=new S();for(const c of [realm.Array,realm.Function,realm.Object,realm.Number,realm.String,realm.Boolean,realm.Date,realm.TypeError]){
    let p=c.prototype;while(p){if(!seen.has(p)){seen.add(p);const prototype=p,before=descriptors(p),ks=keys(p),parent=getPrototype(p);
      protoAudits.push(()=>{const relevant=k=>prototype!==target[0]||k!==target[1];return getPrototype(prototype)===parent&&
        stringify(keys(prototype).filter(relevant))===stringify(ks.filter(relevant))&&ks.filter(relevant).every(k=>{
          const a=descriptor(before,k).value,b=descriptor(prototype,k);return !!b&&a.value===b.value&&a.get===b.get&&a.set===b.set&&a.enumerable===b.enumerable&&a.configurable===b.configurable&&a.writable===b.writable;});});}
      p=getPrototype(p);}}
  }
  // Native clock is installed into learner realm; original observer task timer stays captured.
  let now=0,sequence=0,registeredTimers=0,callbackEvents=0,pending=0,retained=0,observationFailure;
  const timers=new M(),slots=new M(),protectedValues=new M(),counts=new M(),settled=new M(),observations=[];
  const setTimer=(fn,delay=0)=>{if(typeof fn!=='function'||!N.isInteger(delay)||delay<0||delay>1000||++registeredTimers>256||timers.size>=64)fault();
    const id=++sequence;timers.set(id,{fn,time:now+delay,sequence:id});return id;};
  const clearTimer=id=>{timers.delete(id);};
  define(candidateWindow,'setTimeout',{value:setTimer,writable:false,configurable:false});
  define(candidateWindow,'clearTimeout',{value:clearTimer,writable:false,configurable:false});
  define(realm.Date,'now',{value:()=>now,writable:false,configurable:false});
  define(candidateWindow,'performance',{value:freeze({now:()=>now}),writable:false,configurable:false});
  const checkpoint=async()=>{await new P(resolve=>taskTimer(resolve,0));if(observationFailure)fault();};
  const advance=async time=>{if(!N.isInteger(time)||time<now||time>10000)fault();await checkpoint();
    for(;;){const next=[...timers].filter(([,t])=>t.time<=time).sort((a,b)=>a[1].time-b[1].time||a[1].sequence-b[1].sequence)[0];
      if(!next)break;timers.delete(next[0]);now=next[1].time;next[1].fn();await checkpoint();}now=time;};
  const emit=event=>{if(disposed)return;if(observations.length>=12000)fault();observations.push(event);};
  const slot=id=>slots.has(id)?slots.get(id):fault();
  const bind=(id,v)=>{if(slots.has(id)||slots.size>=96)fault();slots.set(id,v);};
  const encoded=(root,skip)=>{const active=new S();let nodes=0;
    const visit=(v,depth)=>{if(++nodes>12000||depth>30)fault();
      if(v===undefined)return {kind:'undefined'};
      if(v===null||typeof v==='boolean'||typeof v==='string'){if(typeof v==='string'&&v.length>65536)fault();return {kind:'scalar',value:v};}
      if(typeof v==='number'){if(!N.isSafeInteger(v))fault();return {kind:'scalar',value:v};}
      for(const [id,known]of slots)if(program.binding.slug!=='differences-between-two-objects'&&id!==skip&&known===v)return {kind:'ref',handle:id};
      if(!v||typeof v!=='object'||active.has(v))fault();active.add(v);
      const ks=keys(v),ds=descriptors(v);if(ks.length>12001||ks.some(k=>typeof k!=='string'))fault();let out;
      if(A.isArray(v)){if(v.length>12000||ks.length!==v.length+1||ks.some(k=>k!=='length'&&(!/^(0|[1-9][0-9]*)$/.test(k)||N(k)>=v.length)))fault();
        out={kind:'array',items:A.from({length:v.length},(_,i)=>{const d=ds[T(i)];if(!d||!O.hasOwn(d,'value')||!d.enumerable)fault();return visit(d.value,depth+1);})};
      }else{const proto=getPrototype(v);if(proto!==null&&proto!==O.prototype&&proto!==realm.Object.prototype)fault();
        out={kind:'object',entries:ks.sort().map(k=>{const d=ds[k];if(!O.hasOwn(d,'value')||!d.enumerable)fault();return [k,visit(d.value,depth+1)];})};}
      active.delete(v);return out;};return visit(root,0);};
  class Base{}class Child extends Base{}const SameA=class Same{},SameB=class Same{};
  const fixtures={'home-number':realm.Number,'subclass-value':new Child(),'subclass-base':Base,'same-value':new SameA(),'same-other':SameB};
  const materialize=v=>{if(++retained>2048)fault();switch(v.kind){
    case 'undefined':return undefined;case 'scalar':return v.value;case 'ref':return slot(v.handle);case 'fixture':return fixtures[v.id];
    case 'array':{const out=new realm.Array();for(let i=0;i<v.items.length;i++)define(out,T(i),{value:materialize(v.items[i]),enumerable:true,writable:true,configurable:true});return out;}
    case 'object':{const out=new realm.Object();for(const [k,child]of v.entries)define(out,k,{value:materialize(child),enumerable:true,writable:true,configurable:true});return out;}
    default:fault();}};
  const isPromise=v=>{try{apply(then,v,[()=>{},()=>{}]);return true;}catch{return false;}};
  const observeCallback=(id,args,receiver,seeReceiver,body)=>{if(++callbackEvents>128||args.length>64)fault();
    const ordinal=counts.get(id)??0;counts.set(id,ordinal+1);emit({tag:'callback',label:id,ordinal,time:now,args:args.map(v=>encoded(v)),...(seeReceiver?{receiver:encoded(receiver)}:{})});
    let result;try{result=body();}catch(error){if(error instanceof ObserverFailure)throw error;emit({tag:'callback-result',label:id,ordinal,time:now,outcome:'throw',value:encoded(error)});throw error;}
    emit(isPromise(result)?{tag:'callback-result',label:id,ordinal,time:now,outcome:'promise'}:
      {tag:'callback-result',label:id,ordinal,time:now,outcome:'return',value:encoded(result)});return result;};
  const makeCallback=(id,spec)=>{const body=(receiver,args)=>{const number=i=>{if(!N.isSafeInteger(args[i]))fault();return args[i];};switch(spec.id){
    case 'subtract-index':return number(0)-number(1);case 'index-parity':return number(1)%2;
    case 'fresh-empty-array':return new realm.Array();case 'return-undefined':case 'record-only':return undefined;
    case 'sum-value-index':return number(0)+number(1)+number(2);case 'product':return number(0)*number(1);
    case 'add3':return number(0)+3;case 'double':return number(0)*2;case 'negate':return -number(0);case 'sum2':return number(0)+number(1);
    case 'typeof-argument':return typeof args[0];case 'fresh-n-object':{const out=new realm.Object();define(out,'n',{value:args[0],enumerable:true,writable:true,configurable:true});return out;}
    case 'throw-known':throw materialize(spec.value);case 'arguments-length':return args.length;case 'return-handle':return materialize(spec.value);
    case 'strict-return-this':return receiver;case 'string-parity':return T(number(0)%2);case 'constant-proto-key':return '__proto__';case 'fail-if-called':fault();break;
    case 'already-resolved':return P.resolve(materialize(spec.value));
    case 'delayed-resolve':return new P(resolve=>setTimer(()=>resolve(materialize(spec.value)),spec.delay));
    case 'delayed-reject':return new P((_,reject)=>setTimer(()=>reject(materialize(spec.value)),spec.delay));default:fault();}};
    const run=(receiver,args)=>observeCallback(id,args,receiver,spec.observeReceiver,()=>body(receiver,args));let fn;
    switch(spec.arity){case 0:fn=function(){return run(this,A.from(arguments));};break;case 1:fn=function(_a){return run(this,A.from(arguments));};break;
      case 2:fn=function(_a,_b){return run(this,A.from(arguments));};break;case 3:fn=function(_a,_b,_c){return run(this,A.from(arguments));};break;default:fault();}
    return fn;};
  const callable=v=>typeof v==='function'?v:fault();
  const method=(v,name)=>callable(get(v,name));
  const brand=(value,expected)=>new P(resolve=>{if(brandResolve)fault();brandValue=value;brandExpected=expected;brandResolve=resolve;});
  const track=(promise,label)=>{if(!isPromise(promise)||++pending>64)fault();settled.set(label,false);emit({tag:'promise',label,state:'pending',time:now});
    const observed=apply(then,promise,[value=>{pending--;settled.set(label,true);emit({tag:'promise',label,state:'fulfilled',time:now,value:encoded(value)});},
      value=>{pending--;settled.set(label,true);emit({tag:'promise',label,state:'rejected',time:now,value:encoded(value)});}]);
    apply(then,observed,[undefined,error=>{observationFailure=error;faulted=true;}]);};
  const capture=(a,value)=>{if(a.capture==='value')emit({tag:'return',label:a.label,phase:a.phase,value:encoded(value)});
    else{if(a.capture==='callable'&&typeof value!=='function')fault();if(a.capture==='object'&&(!value||typeof value!=='object'))fault();
      emit({tag:'control',label:a.label,phase:a.phase,kind:a.capture});}
    if(a.save)bind(a.save,value);if(a.capture==='promise')track(value,a.save??a.label);};
  const emitter=a=>{const em=slot(a.target),error=slot('e');let changed=false;
    const listener=(id,value,body)=>function(){return observeCallback(id,A.from(arguments),this,true,()=>{body?.();return value;});};
    const c=listener('listener-c','C');const first=a.mode==='duplicates'?listener('listener-a','shared'):a.mode==='throws'?function(){return observeCallback('listener-a',A.from(arguments),this,true,()=>{throw error;});}:
      listener('listener-a','A',()=>{if(!changed){changed=true;const b=slot('subscription-b');apply(method(b,'unsubscribe'),b,[]);const added=apply(method(em,'subscribe'),em,['evt',c]);
        if(!added||typeof added!=='object')fault();emit({tag:'control',label:'added-c',phase:'call',kind:'object'});}});
    const second=a.mode==='duplicates'?first:listener('listener-b','B');bind('listener-a',first);bind('listener-b',second);bind('listener-c',c);
    const s1=apply(method(em,'subscribe'),em,['evt',first]),s2=apply(method(em,'subscribe'),em,['evt',second]);if(!s1||typeof s1!=='object'||!s2||typeof s2!=='object')fault();
    bind('subscription-a',s1);emit({tag:'control',label:'subscription-a',phase:'setup',kind:'object'});bind('subscription-b',s2);emit({tag:'control',label:'subscription-b',phase:'setup',kind:'object'});
    emit({tag:'check',label:'distinct-subscriptions',value:s1!==s2});};
  const execute=async exports=>{const entry=callable(exports[program.entrypoint.name]);
    for(const a of program.actions){if(faulted)fault();switch(a.op){
      case 'value':{const value=materialize(a.value);if(a.frozen&&value&&typeof value==='object')freeze(value);bind(a.save,value);if(a.protect)protectedValues.set(a.save,snapshots(value));break;}
      case 'callback':{const fn=makeCallback(a.save,a.spec);if(a.linkFunctionPrototype)O.setPrototypeOf(fn,realm.Function.prototype);bind(a.save,fn);break;}
      case 'call':case 'method':{const args=a.args.map(materialize),receiver=a.op==='call'?materialize(a.receiver):slot(a.target);
        const fn=a.op==='call'?(a.target==='export'?entry:callable(slot(a.target))):method(receiver,a.method);let value;
        try{value=apply(fn,receiver,args);}catch(error){if(error instanceof ObserverFailure)throw error;emit({tag:'throw',label:a.label,phase:a.phase,value:encoded(error)});break;}
        if(a.capture==='iterator')await brand(value,'generator');if(a.capture==='promise')await brand(value,'promise');
        capture(a,value);break;}
      case 'construct':{const value=construct(entry,a.args.map(materialize));bind(a.save,value);emit({tag:'control',label:a.label,phase:a.phase,kind:'object'});break;}
      case 'next':case 'return':{const it=slot(a.target);await brand(it,'generator');const r=apply(method(it,a.op),it,a.op==='return'?[materialize(a.value)]:[]);
        if(!r||typeof r!=='object'||typeof r.done!=='boolean')fault();emit({tag:'iterator',label:a.label,value:encoded(r.value),done:r.done});break;}
      case 'mutate':{const array=slot(a.target);if(!A.isArray(array)||a.index>=array.length)fault();array[a.index]=materialize(a.value);break;}
      case 'coerce':{const v=slot(a.target);emit({tag:'return',label:a.label,phase:a.phase,value:encoded(a.mode==='number'?+v:T(v))});break;}
      case 'checkpoint':await checkpoint();break;case 'advance':await advance(a.time);break;
      case 'check':{const v=slot(a.target);let value;switch(a.check){
        case 'unchanged':if(!protectedValues.has(a.target))fault();value=protectedValues.get(a.target)();break;
        case 'fresh-array':value=A.isArray(v)&&v!==slot(a.against);break;
        case 'fresh-chunks':value=A.isArray(v)&&v!==slot(a.against)&&v.every(c=>A.isArray(c)&&c!==slot(a.against)&&c!==v)&&new S(v).size===v.length;break;
        case 'null-prototype':value=!!v&&typeof v==='object'&&getPrototype(v)===null;break;
        case 'pending':value=settled.get(a.target)===false;break;case 'callbacks-zero':value=(counts.get(a.target)??0)===0;break;default:fault();}
        emit({tag:'check',label:a.label,value});break;}
      case 'prototype-check':{if(!target)fault();const d=descriptor(target[0],target[1]);emit({tag:'descriptor',label:'prototype',exists:!!d,enumerable:!!d?.enumerable,configurable:!!d?.configurable,writable:!!d?.writable});
        emit({tag:'check',label:'only-named-prototype',value:protoAudits.every(audit=>audit())});break;}
      case 'emitter-setup':emitter(a);break;default:fault();}}
    if(faulted||observationFailure||(target&&!protoAudits.every(audit=>audit())))fault();
    const text=stringify(observations);if(new U8().encode(text).byteLength>65536)fault();return text;};
  return freeze({
    start(exports){if(started)fault();started=true;const running=execute(exports);apply(then,running,[text=>{resultText=text;finished=true;disposed=true;timers.clear();},()=>{faulted=true;finished=true;disposed=true;timers.clear();}]);},
    state(){return {finished,faulted,brandExpected:brandResolve?brandExpected:null};},
    brandTarget(){if(!brandResolve)fault();return brandValue;},
    confirmBrand(){if(!brandResolve)fault();const resolve=brandResolve;brandResolve=undefined;brandValue=undefined;resolve();},
    result(){if(!finished||faulted||typeof resultText!=='string')fault();return resultText;},
  });
}
