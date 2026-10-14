import { z } from "zod/v3";
import { authorKit as k, type AuthorRandom } from "./author-kit";
const integer = (low: number, high: number) =>
  z.number().int().min(low).max(high);
const cell = integer(-10000, 10000);
const matrix = (size: number, square = false) =>
  z
    .array(z.array(cell).max(size))
    .max(size)
    .refine((rows) =>
      rows.every(
        (row) => row.length === (square ? rows.length : (rows[0]?.length ?? 0)),
      ),
    );
const point = (bound: number) =>
  z.tuple([integer(-bound, bound), integer(-bound, bound)]);
type Point = [number, number];
const gcd = (a: number, b: number): number => {
  while (b) [a, b] = [b, a % b];
  return a;
};
const bigGcd = (a: bigint, b: bigint): bigint => {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
};
const squareSchema = z.object({ matrix: matrix(20, true) }).strict();
const rectangularSchema = z.object({ matrix: matrix(20) }).strict();
const randomMatrix = (r: AuthorRandom, max = 5, square = false): number[][] => {
  const rows = r.int(0, max),
    columns = square ? rows : r.int(0, max);
  return Array.from({ length: rows }, () =>
    Array.from({ length: columns }, () => r.int(-4, 4)),
  );
};
function maximumLine(points: Point[]): number {
  let best = 0;
  for (let i = 0; i < points.length; i++) {
    const slopes = new Map<string, number>();
    let same = 1,
      group = 0;
    for (let j = 0; j < points.length; j++)
      if (i !== j) {
        let dx = BigInt(points[j]![0]) - BigInt(points[i]![0]),
          dy = BigInt(points[j]![1]) - BigInt(points[i]![1]);
        if (dx === 0n && dy === 0n) {
          same++;
          continue;
        }
        const divisor = bigGcd(dx, dy);
        dx /= divisor;
        dy /= divisor;
        if (dx < 0n || (dx === 0n && dy < 0n)) {
          dx = -dx;
          dy = -dy;
        }
        const key = dx + "," + dy,
          count = (slopes.get(key) ?? 0) + 1;
        slopes.set(key, count);
        group = Math.max(group, count);
      }
    best = Math.max(best, same + group);
  }
  return best;
}
function pairLines(points: Point[]): number {
  if (points.length < 2) return points.length;
  let best = 1,
    hasDistinct = false;
  for (let a = 0; a < points.length; a++)
    for (let b = a + 1; b < points.length; b++) {
      const p = points[a]!,
        q = points[b]!;
      if (p[0] === q[0] && p[1] === q[1]) continue;
      hasDistinct = true;
      let count = 0;
      for (const s of points)
        if (
          (BigInt(q[0]) - BigInt(p[0])) * (BigInt(s[1]) - BigInt(p[1])) ===
          (BigInt(q[1]) - BigInt(p[1])) * (BigInt(s[0]) - BigInt(p[0]))
        )
          count++;
      best = Math.max(best, count);
    }
  return hasDistinct ? best : points.length;
}
function spiralWalk(rows: number, columns: number): Point[] {
  if (!rows || !columns) return [];
  const seen = Array.from({ length: rows }, () =>
      Array<boolean>(columns).fill(false),
    ),
    result: Point[] = [],
    steps: Point[] = [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ];
  let row = 0,
    column = 0,
    direction = 0;
  for (let used = 0; used < rows * columns; used++) {
    result.push([row, column]);
    seen[row]![column] = true;
    let nextRow = row + steps[direction]![0],
      nextColumn = column + steps[direction]![1];
    if (
      nextRow < 0 ||
      nextRow >= rows ||
      nextColumn < 0 ||
      nextColumn >= columns ||
      seen[nextRow]![nextColumn]
    ) {
      direction = (direction + 1) % 4;
      nextRow = row + steps[direction]![0];
      nextColumn = column + steps[direction]![1];
    }
    row = nextRow;
    column = nextColumn;
  }
  return result;
}
function digitSquares(value: number): number {
  let total = 0;
  while (value) {
    const digit = value % 10;
    total += digit * digit;
    value = Math.floor(value / 10);
  }
  return total;
}
const ROMAN: readonly (readonly [number, string])[] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];
const SYMBOLS: Record<string, number> = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};
function romanGreedy(number: number): string {
  let result = "";
  for (const [value, symbol] of ROMAN)
    while (number >= value) {
      number -= value;
      result += symbol;
    }
  return result;
}
function positionalRoman(number: number): string {
  const places = [
    ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"],
    ["", "X", "XX", "XXX", "XL", "L", "LX", "LXX", "LXXX", "XC"],
    ["", "C", "CC", "CCC", "CD", "D", "DC", "DCC", "DCCC", "CM"],
    ["", "M", "MM", "MMM"],
  ];
  let value = number,
    result = "";
  for (let place = 0; place < 4; place++) {
    result = places[place]![value % 10]! + result;
    value = Math.floor(value / 10);
  }
  return result;
}
const romanSchema = z
  .object({
    roman: z
      .string()
      .min(1)
      .max(15)
      .regex(/^M{0,3}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/),
  })
  .strict();
const powerSchema = z
  .object({
    numerator: integer(-1000, 1000),
    denominator: integer(1, 1000),
    exponent: integer(-128, 128),
  })
  .strict()
  .refine((v) => v.numerator !== 0 || v.exponent >= 0);
function rational(
  numerator: bigint,
  denominator: bigint,
): { numerator: string; denominator: string } {
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = bigGcd(numerator, denominator);
  return {
    numerator: (numerator / divisor).toString(),
    denominator: (denominator / divisor).toString(),
  };
}
function bigPower(base: bigint, exponent: number): bigint {
  let result = 1n;
  while (exponent) {
    if (exponent % 2) result *= base;
    base *= base;
    exponent = Math.floor(exponent / 2);
  }
  return result;
}
const decimal = z
  .string()
  .min(1)
  .max(120)
  .regex(/^(0|[1-9][0-9]*)$/);
const multiplySchema = z.object({ a: decimal, b: decimal }).strict();
function digitProduct(a: string, b: string, carry = true): string {
  const digits = Array<number>(a.length + b.length).fill(0);
  for (let i = 0; i < a.length; i++)
    for (let j = 0; j < b.length; j++)
      digits[i + j + 1] = digits[i + j + 1]! + Number(a[i]) * Number(b[j]);
  for (let i = digits.length - 1; i > 0; i--) {
    if (carry) digits[i - 1] = digits[i - 1]! + Math.floor(digits[i]! / 10);
    digits[i] = digits[i]! % 10;
  }
  return digits.join("").replace(/^0+(?=\d)/, "");
}
const squareOperation = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add"), point: point(1000) }).strict(),
  z.object({ op: z.literal("count"), point: point(1000) }).strict(),
]);
type SquareOperation = { op: "add" | "count"; point: Point };
function squareTrace(
  operations: SquareOperation[],
  deduplicate = false,
): (number | null)[] {
  const counts = new Map<string, number>(),
    locations = new Map<string, Point>(),
    result: (number | null)[] = [];
  const read = (x: number, y: number) => counts.get(x + "," + y) ?? 0;
  for (const operation of operations) {
    const [x, y] = operation.point,
      key = x + "," + y;
    if (operation.op === "add") {
      counts.set(key, deduplicate ? 1 : read(x, y) + 1);
      locations.set(key, operation.point);
      result.push(null);
      continue;
    }
    let total = 0;
    for (const [otherKey, [px, py]] of locations) {
      if (px !== x && Math.abs(px - x) === Math.abs(py - y))
        total += counts.get(otherKey)! * read(x, py) * read(px, y);
    }
    result.push(total);
  }
  return result;
}
const missingSchema = z
  .object({
    rolls: z.array(integer(1, 6)).max(100),
    mean: integer(1, 6),
    missing: integer(0, 100),
  })
  .strict();
const randomDecimal = (r: AuthorRandom, max = 15): string => {
  if (r.int(0, 8) === 0) return "0";
  return (
    String(r.int(1, 9)) +
    Array.from({ length: r.int(0, max - 1) }, () => r.int(0, 9)).join("")
  );
};
export const mathGeometryKits = [
  k(
    "excel-sheet-column-title",
    z.object({ number: integer(1, 2147483647) }).strict(),
    ({ number }) => {
      let value = number,
        result = "";
      while (value) {
        value--;
        result = String.fromCharCode(65 + (value % 26)) + result;
        value = Math.floor(value / 26);
      }
      return result;
    },
    ({ number }) => {
      let width = 1,
        block = 26,
        remaining = number;
      while (remaining > block) {
        remaining -= block;
        width++;
        block *= 26;
      }
      let offset = remaining - 1,
        result = "";
      for (let i = 0; i < width; i++) {
        result = String.fromCharCode(65 + (offset % 26)) + result;
        offset = Math.floor(offset / 26);
      }
      return result;
    },
    ({ number }) => {
      let n = number,
        result = "";
      while (n) {
        result = String.fromCharCode(65 + (n % 26)) + result;
        n = Math.floor(n / 26);
      }
      return result;
    },
    (r) => ({ number: r.int(1, 100000) }),
    { number: 2147483647 },
  ),
  k(
    "greatest-common-divisor-of-strings",
    z
      .object({
        a: z
          .string()
          .min(1)
          .max(200)
          .regex(/^[A-Z]+$/),
        b: z
          .string()
          .min(1)
          .max(200)
          .regex(/^[A-Z]+$/),
      })
      .strict(),
    ({ a, b }) => (a + b === b + a ? a.slice(0, gcd(a.length, b.length)) : ""),
    ({ a, b }) => {
      for (let length = Math.min(a.length, b.length); length >= 1; length--)
        if (a.length % length === 0 && b.length % length === 0) {
          const candidate = a.slice(0, length);
          let valid = true;
          for (const text of [a, b])
            for (let start = 0; start < text.length; start += length)
              if (text.slice(start, start + length) !== candidate)
                valid = false;
          if (valid) return candidate;
        }
      return "";
    },
    ({ a, b }) => {
      let i = 0;
      while (i < a.length && i < b.length && a[i] === b[i]) i++;
      return a.slice(0, i);
    },
    (r) => {
      const block = r.word(r.int(1, 6)).toUpperCase();
      return {
        a: block.repeat(r.int(1, 6)),
        b: r.int(0, 2)
          ? block.repeat(r.int(1, 6))
          : r.word(r.int(1, 15)).toUpperCase(),
      };
    },
    { a: "AB".repeat(100), b: "AB".repeat(100) },
  ),
  k(
    "count-odd-numbers-in-an-interval-range",
    z
      .object({ low: integer(0, 1000000000), high: integer(0, 1000000000) })
      .strict()
      .refine((v) => v.low <= v.high),
    ({ low, high }) => Math.floor((high + 1) / 2) - Math.floor(low / 2),
    ({ low, high }) => {
      const length = high - low + 1;
      return Math.floor(length / 2) + (length % 2 && low % 2 ? 1 : 0);
    },
    ({ low, high }) => Math.floor((high - low + 1) / 2),
    (r) => {
      const low = r.int(0, 1000);
      return { low, high: r.int(low, 2000) };
    },
    { low: 0, high: 1000000000 },
  ),
  k(
    "matrix-diagonal-sum",
    z.object({ matrix: matrix(30, true) }).strict(),
    ({ matrix }) => {
      let result = 0;
      for (let r = 0; r < matrix.length; r++) {
        result += matrix[r]![r]!;
        if (r !== matrix.length - 1 - r)
          result += matrix[r]![matrix.length - 1 - r]!;
      }
      return result;
    },
    ({ matrix }) => {
      let result = 0;
      for (let r = 0; r < matrix.length; r++)
        for (let c = 0; c < matrix.length; c++)
          if (r === c || r + c === matrix.length - 1) result += matrix[r]![c]!;
      return result;
    },
    ({ matrix }) =>
      matrix.reduce(
        (sum, row, r) => sum + row[r]! + row[matrix.length - 1 - r]!,
        0,
      ),
    (r) => ({ matrix: randomMatrix(r, 5, true) }),
    {
      matrix: Array.from({ length: 30 }, (_, r) =>
        Array.from({ length: 30 }, (_, c) => r * 30 + c + 1),
      ),
    },
  ),
  k(
    "max-points-on-a-line",
    z.object({ points: z.array(point(1000000000)).max(60) }).strict(),
    ({ points }) => maximumLine(points),
    ({ points }) => pairLines(points),
    ({ points }) =>
      pairLines([...new Map(points.map((p) => [p.join(","), p])).values()]),
    (r) => ({
      points: Array.from(
        { length: r.int(0, 12) },
        () => [r.int(-5, 5), r.int(-5, 5)] as Point,
      ),
    }),
    {
      points: Array.from({ length: 60 }, (_, i): Point =>
        i < 40
          ? [1000000000 - i * 1000, -1000000000 + i * 2000]
          : ([-1000000000 + i * 13, 1000000000 - i * i] as Point),
      ),
    },
  ),
  k(
    "rotate-image",
    squareSchema,
    ({ matrix }) => {
      const result = matrix.map((row) => [...row]);
      for (let r = 0; r < result.length; r++)
        for (let c = r + 1; c < result.length; c++)
          [result[r]![c], result[c]![r]] = [result[c]![r]!, result[r]![c]!];
      for (const row of result) row.reverse();
      return result;
    },
    ({ matrix }) =>
      Array.from({ length: matrix.length }, (_, r) =>
        Array.from(
          { length: matrix.length },
          (_, c) => matrix[matrix.length - 1 - c]![r]!,
        ),
      ),
    ({ matrix }) =>
      Array.from({ length: matrix.length }, (_, r) =>
        Array.from({ length: matrix.length }, (_, c) => matrix[c]![r]!),
      ),
    (r) => ({ matrix: randomMatrix(r, 5, true) }),
    {
      matrix: Array.from({ length: 20 }, (_, r) =>
        Array.from({ length: 20 }, (_, c) => r * 20 + c),
      ),
    },
  ),
  k(
    "spiral-matrix",
    rectangularSchema,
    ({ matrix }) => {
      const result: number[] = [];
      let top = 0,
        bottom = matrix.length - 1,
        left = 0,
        right = (matrix[0]?.length ?? 0) - 1;
      while (top <= bottom && left <= right) {
        for (let c = left; c <= right; c++) result.push(matrix[top]![c]!);
        top++;
        for (let r = top; r <= bottom; r++) result.push(matrix[r]![right]!);
        right--;
        if (top <= bottom) {
          for (let c = right; c >= left; c--) result.push(matrix[bottom]![c]!);
          bottom--;
        }
        if (left <= right) {
          for (let r = bottom; r >= top; r--) result.push(matrix[r]![left]!);
          left++;
        }
      }
      return result;
    },
    ({ matrix }) =>
      spiralWalk(matrix.length, matrix[0]?.length ?? 0).map(
        ([r, c]) => matrix[r]![c]!,
      ),
    ({ matrix }) => matrix.flat(),
    (r) => ({ matrix: randomMatrix(r) }),
    {
      matrix: Array.from({ length: 20 }, (_, r) =>
        Array.from({ length: 20 }, (_, c) => r * 20 + c),
      ),
    },
  ),
  k(
    "spiral-matrix-ii",
    z.object({ size: integer(0, 20) }).strict(),
    ({ size }) => {
      const result = Array.from({ length: size }, () =>
        Array<number>(size).fill(0),
      );
      let value = 1;
      for (const [r, c] of spiralWalk(size, size)) result[r]![c] = value++;
      return result;
    },
    ({ size }) =>
      Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => {
          const layer = Math.min(r, c, size - 1 - r, size - 1 - c),
            side = size - 2 * layer,
            start = size * size - side * side + 1;
          if (side === 1) return start;
          let offset: number;
          if (r === layer) offset = c - layer;
          else if (c === size - 1 - layer) offset = side - 1 + r - layer;
          else if (r === size - 1 - layer)
            offset = 2 * (side - 1) + (size - 1 - layer - c);
          else offset = 3 * (side - 1) + (size - 1 - layer - r);
          return start + offset;
        }),
      ),
    ({ size }) =>
      Array.from({ length: size }, (_, r) =>
        Array.from({ length: size }, (_, c) => r * size + c + 1),
      ),
    (r) => ({ size: r.int(0, 7) }),
    { size: 20 },
  ),
  k(
    "set-matrix-zeroes",
    rectangularSchema,
    ({ matrix }) => {
      const result = matrix.map((row) => [...row]),
        rows = result.length,
        columns = result[0]?.length ?? 0;
      if (!rows || !columns) return result;
      const firstRow = result[0]!.some((v) => v === 0),
        firstColumn = result.some((row) => row[0] === 0);
      for (let r = 1; r < rows; r++)
        for (let c = 1; c < columns; c++)
          if (result[r]![c] === 0) {
            result[r]![0] = 0;
            result[0]![c] = 0;
          }
      for (let r = 1; r < rows; r++)
        for (let c = 1; c < columns; c++)
          if (result[r]![0] === 0 || result[0]![c] === 0) result[r]![c] = 0;
      if (firstRow) result[0]!.fill(0);
      if (firstColumn) for (const row of result) row[0] = 0;
      return result;
    },
    ({ matrix }) => {
      const zeroRows = new Set<number>(),
        zeroColumns = new Set<number>();
      for (let r = 0; r < matrix.length; r++)
        for (let c = 0; c < (matrix[0]?.length ?? 0); c++)
          if (matrix[r]![c] === 0) {
            zeroRows.add(r);
            zeroColumns.add(c);
          }
      return matrix.map((row, r) =>
        row.map((value, c) =>
          zeroRows.has(r) || zeroColumns.has(c) ? 0 : value,
        ),
      );
    },
    ({ matrix }) => {
      const result = matrix.map((row) => [...row]);
      for (let r = 0; r < result.length; r++)
        for (let c = 0; c < (result[0]?.length ?? 0); c++)
          if (result[r]![c] === 0) {
            result[r]!.fill(0);
            for (const row of result) row[c] = 0;
          }
      return result;
    },
    (r) => ({ matrix: randomMatrix(r) }),
    {
      matrix: Array.from({ length: 20 }, (_, r) =>
        Array.from({ length: 20 }, (_, c) => (r === c ? 0 : r * 20 + c + 1)),
      ),
    },
  ),
  k(
    "happy-number",
    z.object({ number: integer(1, 2147483647) }).strict(),
    ({ number }) => {
      let slow = number,
        fast = number;
      do {
        slow = digitSquares(slow);
        fast = digitSquares(digitSquares(fast));
      } while (fast !== 1 && slow !== fast);
      return fast === 1;
    },
    ({ number }) => {
      const seen = new Set<number>();
      let value = number;
      while (value !== 1 && !seen.has(value)) {
        seen.add(value);
        value = [...String(value)].reduce(
          (sum, digit) => sum + Number(digit) ** 2,
          0,
        );
      }
      return value === 1;
    },
    ({ number }) => digitSquares(number) === 1,
    (r) => ({ number: r.int(1, 100000) }),
    { number: 2147483647 },
  ),
  k(
    "plus-one",
    z
      .object({ digits: z.array(integer(0, 9)).min(1).max(100) })
      .strict()
      .refine((v) => v.digits.length === 1 || v.digits[0] !== 0),
    ({ digits }) => {
      const result = [...digits];
      let carry = 1;
      for (let i = result.length - 1; i >= 0 && carry; i--) {
        const value = result[i]! + carry;
        result[i] = value % 10;
        carry = Math.floor(value / 10);
      }
      if (carry) result.unshift(carry);
      return result;
    },
    ({ digits }) => [...(BigInt(digits.join("")) + 1n).toString()].map(Number),
    ({ digits }) => {
      const result = [...digits];
      result[result.length - 1] = (result[result.length - 1]! + 1) % 10;
      return result;
    },
    (r) => ({ digits: [...randomDecimal(r, 20)].map(Number) }),
    { digits: Array(100).fill(9) },
  ),
  k(
    "palindrome-number",
    z.object({ number: integer(-2147483648, 2147483647) }).strict(),
    ({ number }) => {
      if (number < 0 || (number !== 0 && number % 10 === 0)) return false;
      let remaining = number,
        reversed = 0;
      while (remaining > reversed) {
        reversed = reversed * 10 + (remaining % 10);
        remaining = Math.floor(remaining / 10);
      }
      return remaining === reversed || remaining === Math.floor(reversed / 10);
    },
    ({ number }) => {
      const text = String(number);
      for (let left = 0, right = text.length - 1; left < right; left++, right--)
        if (text[left] !== text[right]) return false;
      return true;
    },
    ({ number }) => {
      const text = String(Math.abs(number));
      return text === [...text].reverse().join("");
    },
    (r) => ({ number: r.int(-100000, 100000) }),
    { number: 2147447412 },
  ),
  k(
    "ugly-number",
    z.object({ number: integer(-2147483648, 2147483647) }).strict(),
    ({ number }) => {
      if (number <= 0) return false;
      let value = number;
      for (const divisor of [2, 3, 5])
        while (value % divisor === 0) value /= divisor;
      return value === 1;
    },
    ({ number }) => {
      if (number < 1) return false;
      let remaining = number;
      for (let divisor = 2; divisor * divisor <= remaining; divisor++)
        if (remaining % divisor === 0) {
          if (divisor !== 2 && divisor !== 3 && divisor !== 5) return false;
          while (remaining % divisor === 0) remaining /= divisor;
        }
      return (
        remaining === 1 || remaining === 2 || remaining === 3 || remaining === 5
      );
    },
    ({ number }) =>
      number > 0 &&
      (number === 1 ||
        number % 2 === 0 ||
        number % 3 === 0 ||
        number % 5 === 0),
    (r) => ({ number: r.int(-20, 100000) }),
    { number: 2147483647 },
  ),
  k(
    "shift-2d-grid",
    z.object({ grid: matrix(20), shift: integer(0, 1000000000) }).strict(),
    ({ grid, shift }) => {
      const rows = grid.length,
        columns = grid[0]?.length ?? 0,
        result = grid.map((row) => [...row]);
      if (!rows || !columns) return result;
      const total = rows * columns;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < columns; c++) {
          const destination = (r * columns + c + (shift % total)) % total;
          result[Math.floor(destination / columns)]![destination % columns] =
            grid[r]![c]!;
        }
      return result;
    },
    ({ grid, shift }) => {
      let result = grid.map((row) => [...row]);
      const columns = grid[0]?.length ?? 0,
        total = grid.length * columns;
      if (!total) return result;
      for (let step = 0; step < shift % total; step++) {
        const next = result.map((row) => [...row]);
        let previous = result.at(-1)!.at(-1)!;
        for (let r = 0; r < result.length; r++)
          for (let c = 0; c < columns; c++) {
            const value = result[r]![c]!;
            next[r]![c] = previous;
            previous = value;
          }
        result = next;
      }
      return result;
    },
    ({ grid, shift }) =>
      grid.map((row) => {
        if (!row.length) return [];
        const offset = shift % row.length;
        return [
          ...row.slice(row.length - offset),
          ...row.slice(0, row.length - offset),
        ];
      }),
    (r) => ({ grid: randomMatrix(r), shift: r.int(0, 1000) }),
    {
      grid: Array.from({ length: 20 }, (_, r) =>
        Array.from({ length: 20 }, (_, c) => r * 20 + c),
      ),
      shift: 999999999,
    },
  ),
  k(
    "roman-to-integer",
    romanSchema,
    ({ roman }) => {
      let result = 0;
      for (let i = 0; i < roman.length; i++) {
        const value = SYMBOLS[roman[i]!]!;
        result +=
          i + 1 < roman.length && value < SYMBOLS[roman[i + 1]!]!
            ? -value
            : value;
      }
      return result;
    },
    ({ roman }) => {
      let start = 0,
        total = 0;
      for (const [value, token] of ROMAN)
        while (roman.slice(start, start + token.length) === token) {
          total += value;
          start += token.length;
        }
      return total;
    },
    ({ roman }) =>
      [...roman].reduce((sum, symbol) => sum + SYMBOLS[symbol]!, 0),
    (r) => ({ roman: positionalRoman(r.int(1, 3999)) }),
    { roman: "MMMCMXCIX" },
  ),
  k(
    "integer-to-roman",
    z.object({ number: integer(1, 3999) }).strict(),
    ({ number }) => romanGreedy(number),
    ({ number }) => positionalRoman(number),
    ({ number }) => {
      let value = number,
        result = "";
      for (const [amount, symbol] of [
        [1000, "M"],
        [500, "D"],
        [100, "C"],
        [50, "L"],
        [10, "X"],
        [5, "V"],
        [1, "I"],
      ] as const)
        while (value >= amount) {
          value -= amount;
          result += symbol;
        }
      return result;
    },
    (r) => ({ number: r.int(1, 3999) }),
    { number: 3888 },
  ),
  k(
    "powx-n",
    powerSchema,
    ({ numerator, denominator, exponent }) => {
      const divisor = bigGcd(BigInt(numerator), BigInt(denominator)),
        n = bigPower(BigInt(numerator) / divisor, Math.abs(exponent)),
        d = bigPower(BigInt(denominator) / divisor, Math.abs(exponent));
      return exponent < 0 ? rational(d, n) : rational(n, d);
    },
    ({ numerator, denominator, exponent }) => {
      let n = 1n,
        d = 1n;
      for (let i = 0; i < Math.abs(exponent); i++) {
        n *= BigInt(numerator);
        d *= BigInt(denominator);
      }
      if (exponent < 0) [n, d] = [d, n];
      if (d < 0n) {
        n = -n;
        d = -d;
      }
      if (n === 0n) return { numerator: "0", denominator: "1" };
      let a = n < 0n ? -n : n,
        b = d,
        shared = 1n;
      while (a % 2n === 0n && b % 2n === 0n) {
        a /= 2n;
        b /= 2n;
        shared *= 2n;
      }
      while (a % 2n === 0n) a /= 2n;
      do {
        while (b % 2n === 0n) b /= 2n;
        if (a > b) [a, b] = [b, a];
        b -= a;
      } while (b !== 0n);
      const divisor = a * shared;
      return {
        numerator: (n / divisor).toString(),
        denominator: (d / divisor).toString(),
      };
    },
    ({ numerator, denominator, exponent }) =>
      rational(
        bigPower(BigInt(numerator), Math.abs(exponent)),
        bigPower(BigInt(denominator), Math.abs(exponent)),
      ),
    (r) => {
      const numerator = r.int(-10, 10),
        denominator = r.int(1, 10);
      return {
        numerator,
        denominator,
        exponent: r.int(numerator === 0 ? 0 : -8, 8),
      };
    },
    { numerator: 997, denominator: 991, exponent: 128 },
  ),
  k(
    "multiply-strings",
    multiplySchema,
    ({ a, b }) => digitProduct(a, b),
    ({ a, b }) => (BigInt(a) * BigInt(b)).toString(),
    ({ a, b }) => digitProduct(a, b, false),
    (r) => ({ a: randomDecimal(r), b: randomDecimal(r) }),
    { a: "9".repeat(120), b: "9".repeat(120) },
  ),
  k(
    "detect-squares",
    z.object({ operations: z.array(squareOperation).max(200) }).strict(),
    ({ operations }) => squareTrace(operations),
    ({ operations }) => {
      const stored: Point[] = [],
        result: (number | null)[] = [];
      for (const operation of operations) {
        if (operation.op === "add") {
          stored.push(operation.point);
          result.push(null);
          continue;
        }
        const [x, y] = operation.point;
        let total = 0;
        for (const [px, py] of stored)
          if (px === x && py !== y) {
            const distance = Math.abs(py - y);
            for (const nextX of [x - distance, x + distance]) {
              let horizontal = 0,
                diagonal = 0;
              for (const [sx, sy] of stored) {
                if (sx === nextX && sy === y) horizontal++;
                if (sx === nextX && sy === py) diagonal++;
              }
              total += horizontal * diagonal;
            }
          }
        result.push(total);
      }
      return result;
    },
    ({ operations }) => squareTrace(operations, true),
    (r) => ({
      operations: Array.from({ length: r.int(0, 25) }, (): SquareOperation => ({
        op: r.int(0, 2) ? "add" : "count",
        point: [r.int(-3, 3), r.int(-3, 3)] as Point,
      })),
    }),
    {
      operations: [
        ...Array.from({ length: 150 }, (_, i) => ({
          op: "add" as const,
          point: (
            [
              [0, 10],
              [10, 0],
              [10, 10],
            ] as Point[]
          )[i % 3]!,
        })),
        ...Array.from({ length: 50 }, () => ({
          op: "count" as const,
          point: [0, 0] as Point,
        })),
      ],
    },
  ),
  k(
    "robot-bounded-in-circle",
    z
      .object({
        instructions: z
          .string()
          .max(1000)
          .regex(/^[GLR]*$/),
      })
      .strict(),
    ({ instructions }) => {
      const directions: Point[] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ];
      let x = 0,
        y = 0,
        direction = 0;
      for (const instruction of instructions) {
        if (instruction === "L") direction = (direction + 3) % 4;
        else if (instruction === "R") direction = (direction + 1) % 4;
        else {
          x += directions[direction]![0];
          y += directions[direction]![1];
        }
      }
      return (x === 0 && y === 0) || direction !== 0;
    },
    ({ instructions }) => {
      let x = 0,
        y = 0,
        dx = 0,
        dy = 1;
      for (let cycle = 0; cycle < 4; cycle++)
        for (const instruction of instructions) {
          if (instruction === "G") {
            x += dx;
            y += dy;
          } else if (instruction === "L") [dx, dy] = [-dy, dx];
          else [dx, dy] = [dy, -dx];
        }
      return x === 0 && y === 0;
    },
    ({ instructions }) => {
      const directions: Point[] = [
        [0, 1],
        [1, 0],
        [0, -1],
        [-1, 0],
      ];
      let x = 0,
        y = 0,
        d = 0;
      for (const instruction of instructions)
        if (instruction === "G") {
          x += directions[d]![0];
          y += directions[d]![1];
        } else d = (d + (instruction === "L" ? 3 : 1)) % 4;
      return x === 0 && y === 0;
    },
    (r) => ({
      instructions: Array.from(
        { length: r.int(0, 25) },
        () => ["G", "L", "R"][r.int(0, 2)],
      ).join(""),
    }),
    { instructions: "G".repeat(999) + "L" },
  ),
  k(
    "zigzag-conversion",
    z
      .object({
        text: z
          .string()
          .max(200)
          .regex(/^[A-Za-z]*$/),
        rows: integer(1, 200),
      })
      .strict(),
    ({ text, rows }) => {
      if (rows === 1 || rows >= text.length) return text;
      const buckets = Array<string>(rows).fill("");
      let row = 0,
        direction = 1;
      for (const c of text) {
        buckets[row] = buckets[row]! + c;
        if (row === 0) direction = 1;
        else if (row === rows - 1) direction = -1;
        row += direction;
      }
      return buckets.join("");
    },
    ({ text, rows }) => {
      if (rows === 1) return text;
      const cycle = 2 * (rows - 1);
      let result = "";
      for (let row = 0; row < rows; row++)
        for (let i = 0; i < text.length; i++) {
          const offset = i % cycle;
          if (
            offset === row ||
            (row > 0 && row < rows - 1 && offset === cycle - row)
          )
            result += text[i];
        }
      return result;
    },
    ({ text, rows }) => {
      const buckets = Array<string>(rows).fill("");
      for (let i = 0; i < text.length; i++)
        buckets[i % rows] = buckets[i % rows]! + text[i]!;
      return buckets.join("");
    },
    (r) => ({ text: r.word(r.int(0, 30)), rows: r.int(1, 12) }),
    { text: "AbCdEfGhIj".repeat(20), rows: 7 },
  ),
  k(
    "find-missing-observations",
    missingSchema,
    ({ rolls, mean, missing }) => {
      if (!missing) return [];
      const total =
        mean * (rolls.length + missing) - rolls.reduce((a, b) => a + b, 0);
      if (total < missing || total > 6 * missing) return [];
      const base = Math.floor(total / missing),
        extra = total % missing;
      return Array.from(
        { length: missing },
        (_, i) => base + (i < extra ? 1 : 0),
      );
    },
    ({ rolls, mean, missing }) => {
      let remaining = mean * (rolls.length + missing);
      for (const roll of rolls) remaining -= roll;
      if (remaining < missing || remaining > 6 * missing) return [];
      const result: number[] = [];
      for (let i = 0; i < missing; i++) {
        const after = missing - i - 1;
        for (let value = 1; value <= 6; value++)
          if (remaining - value >= after && remaining - value <= 6 * after) {
            result.push(value);
            remaining -= value;
            break;
          }
      }
      return result;
    },
    ({ mean, missing }) => Array<number>(missing).fill(mean),
    (r) => ({
      rolls: Array.from({ length: r.int(0, 12) }, () => r.int(1, 6)),
      mean: r.int(1, 6),
      missing: r.int(0, 12),
    }),
    { rolls: Array(100).fill(1), mean: 3, missing: 100 },
  ),
];
