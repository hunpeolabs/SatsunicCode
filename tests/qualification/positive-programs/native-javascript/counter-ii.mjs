const owned = {createCounter:n=>{let x=n;return {increment:()=>++x,decrement:()=>--x,reset:()=>x=n}}};
export default owned;
