// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {EventEmitter:class {constructor(){this.rows=new Map()}subscribe(name,fn){const row={fn,active:true};let rows=this.rows.get(name);if(!rows){rows=[];this.rows.set(name,rows)}rows.push(row);return {unsubscribe:()=>{row.active=false}}}emit(name,args=[]){const rows=(this.rows.get(name)??[]).filter(x=>x.active).slice();return rows.map(row=>Reflect.apply(row.fn,undefined,args))}}};
export default owned;
