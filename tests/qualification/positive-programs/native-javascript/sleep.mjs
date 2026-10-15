const owned = {sleep:ms=>new Promise(resolve=>setTimeout(()=>resolve(undefined),ms))};
export default owned;
