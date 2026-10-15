// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {filterValues:(a,fn)=>a.filter((v,i)=>fn(v,i))};
export default owned;
