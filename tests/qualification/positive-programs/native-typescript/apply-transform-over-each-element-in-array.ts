// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {mapValues:(a,fn)=>a.map((v,i)=>fn(v,i))};
export default owned;
