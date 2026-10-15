const owned = {compose:fs=>x=>fs.reduceRight((v,f)=>f(v),x)};
export default owned;
