const owned = {reduceValues:(a,fn,n)=>a.reduce((value,x,i)=>fn(value,x,i),n)};
export default owned;
