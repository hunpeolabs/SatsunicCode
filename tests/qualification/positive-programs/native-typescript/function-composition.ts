// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {compose:fs=>x=>fs.reduceRight((v,f)=>f(v),x)};
export default owned;
