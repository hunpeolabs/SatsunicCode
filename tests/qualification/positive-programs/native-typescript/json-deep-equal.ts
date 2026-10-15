// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = (()=>{const equal=(a,b)=>{if(a===b)return true;if(a===null||b===null||typeof a!=="object"||typeof b!=="object"||Array.isArray(a)!==Array.isArray(b))return false;const ks=Object.keys(a);return ks.length===Object.keys(b).length&&ks.every(k=>Object.hasOwn(b,k)&&equal(a[k],b[k]))};return {areDeeplyEqual:equal}})();
export default owned;
