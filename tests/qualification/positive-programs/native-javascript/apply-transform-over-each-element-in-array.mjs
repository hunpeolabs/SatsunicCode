const owned = {mapValues:(a,fn)=>a.map((v,i)=>fn(v,i))};
export default owned;
