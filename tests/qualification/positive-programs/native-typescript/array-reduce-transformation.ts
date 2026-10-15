// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {reduceValues:(a,fn,n)=>a.reduce((value,x,i)=>fn(value,x,i),n)};
export default owned;
