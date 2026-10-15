const owned = {installLast:()=>{Object.defineProperty(Array.prototype,"last",{value:function(){return this.length?this[this.length-1]:-1},enumerable:false,writable:true,configurable:true});return undefined}};
export default owned;
