const owned = {fibonacci:function*(){let a=0,b=1;for(;;){yield a;[a,b]=[b,a+b]}}};
export default owned;
