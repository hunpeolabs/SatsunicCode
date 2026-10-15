// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
const ROMAN = [
    [
        1000,
        "M"
    ],
    [
        900,
        "CM"
    ],
    [
        500,
        "D"
    ],
    [
        400,
        "CD"
    ],
    [
        100,
        "C"
    ],
    [
        90,
        "XC"
    ],
    [
        50,
        "L"
    ],
    [
        40,
        "XL"
    ],
    [
        10,
        "X"
    ],
    [
        9,
        "IX"
    ],
    [
        5,
        "V"
    ],
    [
        4,
        "IV"
    ],
    [
        1,
        "I"
    ]
];

function romanGreedy(number) {
    let result = "";
    for (const [value, symbol] of ROMAN)while(number >= value){
        number -= value;
        result += symbol;
    }
    return result;
}

const implementation = ({ number })=>romanGreedy(number);
export function solve(data: unknown): unknown { return implementation(data); }
