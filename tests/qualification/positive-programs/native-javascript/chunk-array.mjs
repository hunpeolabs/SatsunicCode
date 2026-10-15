const owned = {chunk:(a,size)=>{const out=[];for(let i=0;i<a.length;i+=size)out.push(a.slice(i,i+size));return out}};
export default owned;
