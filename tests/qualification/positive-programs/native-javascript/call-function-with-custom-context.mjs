const owned = {installCallWithContext:()=>{Object.defineProperty(Function.prototype,"callWithContext",{value:function(receiver,...args){return Reflect.apply(this,receiver,args)},enumerable:false,writable:true,configurable:true});return undefined}};
export default owned;
