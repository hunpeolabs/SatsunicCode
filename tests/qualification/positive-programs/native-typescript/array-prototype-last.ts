// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {installLast:()=>{Object.defineProperty(Array.prototype,"last",{value:function(){return this.length?this[this.length-1]:-1},enumerable:false,writable:true,configurable:true});return undefined}};
export default owned;
