// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {objectsToMatrix:objects=>{const rows=objects.map(o=>{const row=new Map();const visit=(v,path)=>{if(v!==null&&typeof v==="object"){for(const k of Object.keys(v))visit(v[k],path?path+"."+k:k)}else row.set(path,v)};visit(o,"");return row});const ks=[...new Set(rows.flatMap(row=>[...row.keys()]))].sort();return [ks,...rows.map(row=>ks.map(k=>row.has(k)?row.get(k):""))]}};
export default owned;
