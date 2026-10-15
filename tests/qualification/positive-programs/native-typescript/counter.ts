// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {createCounter:n=>()=>n++};
export default owned;
