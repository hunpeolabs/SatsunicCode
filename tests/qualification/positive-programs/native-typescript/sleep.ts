// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {sleep:ms=>new Promise(resolve=>setTimeout(()=>resolve(undefined),ms))};
export default owned;
