// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ target, cars })=>{
        const sorted = [
            ...cars
        ].sort((a, b)=>b.position - a.position);
        let fleets = 0, distance = 0, speed = 1;
        for (const car of sorted){
            const d = target - car.position;
            if (!fleets || d * speed > distance * car.speed) {
                fleets++;
                distance = d;
                speed = car.speed;
            }
        }
        return fleets;
    };
export function solve(data: unknown): unknown { return implementation(data); }
