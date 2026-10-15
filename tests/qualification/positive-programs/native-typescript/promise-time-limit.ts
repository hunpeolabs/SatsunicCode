// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {timeLimit:(fn,ms)=>function(...args){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject("Time Limit Exceeded"),ms);let p;try{p=Reflect.apply(fn,this,args)}catch(e){clearTimeout(timer);reject(e);return}Promise.resolve(p).then(v=>{clearTimeout(timer);resolve(v)},e=>{clearTimeout(timer);reject(e)})})}};
export default owned;
