const owned = {ArrayWrapper:class {constructor(a){this.items=a.slice()}valueOf(){return this.items.reduce((a,b)=>a+b,0)}toString(){return JSON.stringify(this.items)}}};
export default owned;
