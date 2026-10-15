// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function preorderTokens(t) {
    const by = byId(t), tokens = [], stack = [
        t.root
    ];
    while(stack.length){
        const current = stack.pop();
        if (current === null) {
            tokens.push("#");
            continue;
        }
        const n = by.get(current);
        tokens.push(String(n.value));
        stack.push(n.right, n.left);
    }
    return tokens.join(",");
}

const numberToken = /^(?:0|-?[1-9][0-9]*)$/;

function decodeReference(encoded) {
    if (!encoded.startsWith("T1|")) return null;
    const tokens = encoded.slice(3).split(","), nodes = [];
    const slots = [
        {
            parent: null,
            side: "left"
        }
    ];
    let root = null;
    for (const token of tokens){
        const slot = slots.pop();
        if (!slot) return null;
        if (token === "#") continue;
        if (!numberToken.test(token)) return null;
        const v = Number(token);
        if (!Number.isInteger(v) || Math.abs(v) > 1_000_000 || nodes.length === 1000) return null;
        const n = {
            id: nodes.length,
            value: v,
            left: null,
            right: null
        };
        nodes.push(n);
        if (slot.parent) slot.parent[slot.side] = n.id;
        else root = n.id;
        slots.push({
            parent: n,
            side: "right"
        }, {
            parent: n,
            side: "left"
        });
    }
    return slots.length ? null : {
        root,
        nodes
    };
}

function codecReference(d) {
    if (d.op === "decode") {
        const tree = decodeReference(d.encoded);
        return tree ? {
            ok: true,
            tree
        } : {
            ok: false,
            error: "INVALID_ENCODING"
        };
    }
    const encoded = "T1|" + preorderTokens(d.tree);
    return d.op === "encode" ? {
        ok: true,
        encoded
    } : {
        ok: true,
        encoded,
        tree: decodeReference(encoded)
    };
}

const implementation = codecReference;
export function solve(data: unknown): unknown { return implementation(data); }
