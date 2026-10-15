// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {installGroupBy:()=>{Object.defineProperty(Array.prototype,"groupBy",{value:function(fn){const out=Object.create(null);for(let i=0;i<this.length;i++){const v=this[i],k=fn(v,i);(out[k]??=[]).push(v)}return out},enumerable:false,writable:true,configurable:true});return undefined}};
export default owned;
