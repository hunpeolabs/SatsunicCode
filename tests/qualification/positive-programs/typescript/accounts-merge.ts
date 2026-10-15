// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
class Sets {
    parent;
    size;
    constructor(n){
        this.parent = Array.from({
            length: n
        }, (_, i)=>i);
        this.size = Array(n).fill(1);
    }
    find(a) {
        while(this.parent[a] !== a){
            this.parent[a] = this.parent[this.parent[a]];
            a = this.parent[a];
        }
        return a;
    }
    union(a, b) {
        let x = this.find(a), y = this.find(b);
        if (x === y) return false;
        if (this.size[x] < this.size[y]) [x, y] = [
            y,
            x
        ];
        this.parent[y] = x;
        this.size[x] = this.size[x] + this.size[y];
        return true;
    }
}

function accountSort(accounts) {
    return accounts.sort((a, b)=>a.name < b.name ? -1 : a.name > b.name ? 1 : a.emails[0] < b.emails[0] ? -1 : a.emails[0] > b.emails[0] ? 1 : 0);
}

const implementation = ({ accounts })=>{
        const sets = new Sets(accounts.length), owners = new Map();
        accounts.forEach((a, i)=>a.emails.forEach((email)=>{
                const old = owners.get(email);
                if (old !== undefined) sets.union(i, old);
                else owners.set(email, i);
            }));
        const groups = new Map();
        accounts.forEach((a, i)=>{
            const root = sets.find(i), group = groups.get(root) ?? {
                name: a.name,
                emails: new Set()
            };
            for (const email of a.emails)group.emails.add(email);
            groups.set(root, group);
        });
        return accountSort([
            ...groups.values()
        ].map((g)=>({
                name: g.name,
                emails: [
                    ...g.emails
                ].sort()
            })));
    };
export function solve(data: unknown): unknown { return implementation(data); }
