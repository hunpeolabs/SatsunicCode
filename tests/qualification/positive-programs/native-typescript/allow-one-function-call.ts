// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {once:fn=>{let called=false;return function(...args){if(called)return undefined;called=true;return Reflect.apply(fn,this,args)}}};
export default owned;
