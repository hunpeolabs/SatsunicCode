// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = (()=>{const diff=(a,b)=>{if(a===b)return {};if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return [a,b];const out={};for(const k of Object.keys(a)){if(Object.hasOwn(b,k)){const v=diff(a[k],b[k]);if(Array.isArray(v)||Object.keys(v).length)Object.defineProperty(out,k,{value:v,enumerable:true,writable:true,configurable:true})}}return out};return {objectDiff:diff}})();
export default owned;
