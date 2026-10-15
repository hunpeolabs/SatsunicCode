const owned = {once:fn=>{let called=false;return function(...args){if(called)return undefined;called=true;return Reflect.apply(fn,this,args)}}};
export default owned;
