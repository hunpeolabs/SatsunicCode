const owned = {throttle:(fn,ms)=>{let active=false,pending;const tick=()=>{if(pending){const last=pending;pending=undefined;Reflect.apply(fn,last.receiver,last.args);setTimeout(tick,ms)}else active=false};return function(...args){if(!active){active=true;Reflect.apply(fn,this,args);setTimeout(tick,ms)}else pending={receiver:this,args};return undefined}}};
export default owned;
