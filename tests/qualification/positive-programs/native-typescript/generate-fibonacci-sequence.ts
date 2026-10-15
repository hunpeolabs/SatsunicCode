// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {fibonacci:function*(){let a=0,b=1;for(;;){yield a;[a,b]=[b,a+b]}}};
export default owned;
