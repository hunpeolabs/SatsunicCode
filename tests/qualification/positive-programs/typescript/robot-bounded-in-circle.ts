// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ instructions })=>{
        const directions = [
            [
                0,
                1
            ],
            [
                1,
                0
            ],
            [
                0,
                -1
            ],
            [
                -1,
                0
            ]
        ];
        let x = 0, y = 0, direction = 0;
        for (const instruction of instructions){
            if (instruction === "L") direction = (direction + 3) % 4;
            else if (instruction === "R") direction = (direction + 1) % 4;
            else {
                x += directions[direction][0];
                y += directions[direction][1];
            }
        }
        return x === 0 && y === 0 || direction !== 0;
    };
export function solve(data: unknown): unknown { return implementation(data); }
