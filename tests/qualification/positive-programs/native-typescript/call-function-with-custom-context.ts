// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {installCallWithContext:()=>{Object.defineProperty(Function.prototype,"callWithContext",{value:function(receiver,...args){return Reflect.apply(this,receiver,args)},enumerable:false,writable:true,configurable:true});return undefined}};
export default owned;
