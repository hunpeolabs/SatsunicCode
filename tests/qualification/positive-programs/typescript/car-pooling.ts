// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: tries-heap; no author/oracle/bank imports at learner runtime.


const implementation = ({ trips, capacity })=>{
        const deltas = new Map();
        for (const trip of trips){
            deltas.set(trip.start, (deltas.get(trip.start) ?? 0) + trip.passengers);
            deltas.set(trip.end, (deltas.get(trip.end) ?? 0) - trip.passengers);
        }
        let passengers = 0;
        for (const position of [
            ...deltas.keys()
        ].sort((a, b)=>a - b)){
            passengers += deltas.get(position);
            if (passengers > capacity) return false;
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
