// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {checkIfInstanceOf:(v,C)=>{if(v==null||typeof C!=="function")return false;return Object(v) instanceof C}};
export default owned;
