// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {curry:fn=>{const collect=args=>function(...next){const all=args.concat(next);return all.length>=fn.length?Reflect.apply(fn,this,all):collect(all)};return collect([])}};
export default owned;
