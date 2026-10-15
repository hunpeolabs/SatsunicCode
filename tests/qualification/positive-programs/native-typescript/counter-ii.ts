// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {createCounter:n=>{let x=n;return {increment:()=>++x,decrement:()=>--x,reset:()=>x=n}}};
export default owned;
