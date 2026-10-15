// @ts-nocheck -- owned executable fixture; target runtime strips types.
const owned: unknown = {inorderTraversal:function* inorderTraversal(a){for(const v of a){if(Array.isArray(v))yield* inorderTraversal(v);else yield v}}};
export default owned;
