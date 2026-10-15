// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {memoize:fn=>{const cache=new Map();return function(...args){const k=JSON.stringify(args);if(cache.has(k))return cache.get(k);const value=Reflect.apply(fn,this,args);cache.set(k,value);return value}}};
export default owned;
