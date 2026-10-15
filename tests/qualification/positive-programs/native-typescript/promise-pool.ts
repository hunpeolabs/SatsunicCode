// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {promisePool:(fs,n)=>new Promise((resolve,reject)=>{const out=new Array(fs.length);let active=0,next=0,done=0,failed=false;const launch=()=>{while(!failed&&active<n&&next<fs.length){const i=next++;active++;Promise.resolve(Reflect.apply(fs[i],undefined,[])).then(v=>{active--;out[i]=v;done++;if(done===fs.length)resolve(out);else launch()},e=>{failed=true;reject(e)})}};if(!fs.length)resolve([]);else launch()})};
export default owned;
