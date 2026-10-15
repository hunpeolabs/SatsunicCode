// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {TimeLimitedCache:class {constructor(){this.rows=new Map()}live(k){const v=this.rows.get(k);if(v&&Date.now()>=v.end){this.rows.delete(k);return undefined}return v}set(k,v,ms){const exists=!!this.live(k);this.rows.set(k,{v,end:Date.now()+ms});return exists}get(k){return this.live(k)?.v??-1}count(){for(const k of this.rows.keys())this.live(k);return this.rows.size}}};
export default owned;
