// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {debounce:(fn,ms)=>{let timer;return function(...args){clearTimeout(timer);const receiver=this;timer=setTimeout(()=>Reflect.apply(fn,receiver,args),ms);return undefined}}};
export default owned;
