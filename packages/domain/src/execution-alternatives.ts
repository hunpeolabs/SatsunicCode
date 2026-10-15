// Server-owned predicates over already bounded, detached JSON. No learner code.
const integer = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= lo && v <= hi;
function record(v: unknown, fields: string[]): v is Record<string, unknown> {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  const proto = Object.getPrototypeOf(v),
    descriptors = Object.getOwnPropertyDescriptors(v);
  return (
    (proto === Object.prototype || proto === null) &&
    Reflect.ownKeys(v).length === fields.length &&
    fields.every(
      (key) =>
        descriptors[key]?.enumerable &&
        Object.hasOwn(descriptors[key]!, "value"),
    )
  );
}
function dense(v: unknown, max: number): v is unknown[] {
  if (
    !Array.isArray(v) ||
    v.length > max ||
    Reflect.ownKeys(v).length !== v.length + 1
  )
    return false;
  const keys = Object.keys(v),
    descriptors = Object.getOwnPropertyDescriptors(v);
  return (
    keys.length === v.length &&
    keys.every(
      (key, i) =>
        key === String(i) && Object.hasOwn(descriptors[key]!, "value"),
    )
  );
}
type DirectedGraph = { adjacency: number[][]; indegree: number[] };
function acyclic(graph: DirectedGraph): boolean {
  const indegree = [...graph.indegree],
    queue = indegree.flatMap((degree, i) => (degree === 0 ? [i] : []));
  for (let at = 0; at < queue.length; at++)
    for (const next of graph.adjacency[queue[at]!]!) {
      indegree[next]!--;
      if (indegree[next] === 0) queue.push(next);
    }
  return queue.length === indegree.length;
}
function topological(input: unknown, actual: unknown): boolean {
  if (
    !record(input, ["numCourses", "prerequisites"]) ||
    !integer(input.numCourses, 0, 200) ||
    !dense(input.prerequisites, 2000) ||
    !dense(actual, 200)
  )
    return false;
  const n = input.numCourses,
    graph: DirectedGraph = {
      adjacency: Array.from({ length: n }, () => []),
      indegree: Array(n).fill(0),
    },
    seen = new Set<string>();
  for (const pair of input.prerequisites) {
    if (
      !dense(pair, 2) ||
      pair.length !== 2 ||
      !integer(pair[0], 0, n - 1) ||
      !integer(pair[1], 0, n - 1)
    )
      return false;
    const key = pair[0] + ":" + pair[1];
    if (seen.has(key)) return false;
    seen.add(key);
    graph.adjacency[pair[1]]!.push(pair[0]);
    graph.indegree[pair[0]]!++;
  }
  if (!acyclic(graph)) return actual.length === 0;
  if (
    actual.length !== n ||
    !actual.every((v) => integer(v, 0, n - 1)) ||
    new Set(actual).size !== n
  )
    return false;
  const positions = Array<number>(n);
  actual.forEach((v, i) => (positions[v as number] = i));
  return graph.adjacency.every((neighbors, prerequisite) =>
    neighbors.every((course) => positions[prerequisite]! < positions[course]!),
  );
}
function alien(input: unknown, actual: unknown): boolean {
  if (
    !record(input, ["words"]) ||
    !dense(input.words, 200) ||
    !input.words.every(
      (w) => typeof w === "string" && w.length <= 20 && /^[a-z]*$/.test(w),
    ) ||
    typeof actual !== "string"
  )
    return false;
  const words = input.words as string[],
    letters = [...new Set(words.join(""))],
    indices = new Map(letters.map((c, i) => [c, i])),
    graph: DirectedGraph = {
      adjacency: letters.map(() => []),
      indegree: letters.map(() => 0),
    },
    seen = new Set<string>();
  for (let i = 1; i < words.length; i++) {
    const a = words[i - 1]!,
      b = words[i]!;
    let j = 0;
    while (j < a.length && j < b.length && a[j] === b[j]) j++;
    if (j === b.length && a.length > b.length) return actual === "";
    if (j === a.length || j === b.length) continue;
    const from = indices.get(a[j]!)!,
      to = indices.get(b[j]!)!,
      key = from + ":" + to;
    if (!seen.has(key)) {
      seen.add(key);
      graph.adjacency[from]!.push(to);
      graph.indegree[to]!++;
    }
  }
  if (!acyclic(graph)) return actual === "";
  if (
    actual.length !== letters.length ||
    new Set(actual).size !== letters.length ||
    [...actual].some((c) => !indices.has(c))
  )
    return false;
  const positions = new Map([...actual].map((c, i) => [c, i]));
  return graph.adjacency.every((neighbors, from) =>
    neighbors.every(
      (to) => positions.get(letters[from]!)! < positions.get(letters[to]!)!,
    ),
  );
}
export function validAlgorithmAlternative(
  policy: string,
  input: unknown,
  actual: unknown,
): boolean {
  if (policy === "topological-order-v1") return topological(input, actual);
  if (policy === "alien-alphabet-order-v1") return alien(input, actual);
  if (policy === "closest-point-indices-v1") {
    if (
      !record(input, ["points", "k"]) ||
      !dense(input.points, 500) ||
      !integer(input.k, 0, input.points.length) ||
      !dense(actual, 500) ||
      actual.length !== input.k
    )
      return false;
    const distances: number[] = [];
    for (const point of input.points) {
      if (
        !dense(point, 2) ||
        point.length !== 2 ||
        !integer(point[0], -10000, 10000) ||
        !integer(point[1], -10000, 10000)
      )
        return false;
      distances.push(point[0] * point[0] + point[1] * point[1]);
    }
    if (
      !actual.every((i) => integer(i, 0, distances.length - 1)) ||
      new Set(actual).size !== actual.length
    )
      return false;
    const selected = new Set(actual as number[]);
    let largest = -Infinity,
      smallest = Infinity;
    for (let i = 0; i < distances.length; i++)
      if (selected.has(i)) largest = Math.max(largest, distances[i]!);
      else smallest = Math.min(smallest, distances[i]!);
    return largest <= smallest;
  }
  if (policy === "reorganized-string-v1") {
    if (
      !record(input, ["text"]) ||
      typeof input.text !== "string" ||
      input.text.length > 200 ||
      !/^[a-z]*$/.test(input.text) ||
      typeof actual !== "string"
    )
      return false;
    const counts = new Map<string, number>();
    for (const c of input.text) counts.set(c, (counts.get(c) ?? 0) + 1);
    const maximum = Math.max(0, ...counts.values());
    if (maximum > Math.ceil(input.text.length / 2)) return actual === "";
    if (actual.length !== input.text.length) return false;
    for (let i = 0; i < actual.length; i++) {
      const c = actual[i]!,
        count = counts.get(c) ?? 0;
      if (!count || (i > 0 && actual[i - 1] === c)) return false;
      counts.set(c, count - 1);
    }
    return true;
  }
  if (policy === "longest-happy-string-v1") {
    if (
      !record(input, ["a", "b", "c"]) ||
      !integer(input.a, 0, 100) ||
      !integer(input.b, 0, 100) ||
      !integer(input.c, 0, 100) ||
      typeof actual !== "string"
    )
      return false;
    const total = input.a + input.b + input.c,
      most = Math.max(input.a, input.b, input.c);
    if (
      total > 100 ||
      actual.length !== Math.min(total, 3 * (total - most) + 2)
    )
      return false;
    const counts: Record<string, number> = {
      a: input.a,
      b: input.b,
      c: input.c,
    };
    for (let i = 0; i < actual.length; i++) {
      const c = actual[i]!;
      if (
        !Object.hasOwn(counts, c) ||
        counts[c]! <= 0 ||
        (i >= 2 && actual[i - 1] === c && actual[i - 2] === c)
      )
        return false;
      counts[c]!--;
    }
    return true;
  }
  if (policy === "missing-dice-rolls-v1") {
    if (!record(input, ["rolls", "mean", "missing"]) || !dense(input.rolls, 100) ||
        !input.rolls.every(v => integer(v, 1, 6)) || !integer(input.mean, 1, 6) ||
        !integer(input.missing, 0, 100) || !dense(actual, 100)) return false;
    const required = input.mean * (input.rolls.length + input.missing) -
      (input.rolls as number[]).reduce((sum, v) => sum + v, 0);
    if (required < input.missing || required > 6 * input.missing)
      return actual.length === 0;
    return actual.length === input.missing && actual.every(v => integer(v, 1, 6)) &&
      (actual as number[]).reduce((sum, v) => sum + v, 0) === required;
  }
  if (policy === "gas-station-start-v1") {
    if (!record(input, ["gas", "cost"]) || !dense(input.gas, 1000) ||
        !dense(input.cost, 1000) || input.gas.length === 0 ||
        input.gas.length !== input.cost.length ||
        !input.gas.every(v => integer(v, 0, 1000000)) ||
        !input.cost.every(v => integer(v, 0, 1000000)) ||
        !integer(actual, -1, input.gas.length - 1)) return false;
    const gas = input.gas as number[], cost = input.cost as number[];
    const total = gas.reduce((sum, value, i) => sum + value - cost[i]!, 0);
    if (actual === -1) return total < 0;
    let tank = 0;
    for (let step = 0; step < gas.length; step++) {
      const at = (actual + step) % gas.length;
      tank += gas[at]! - cost[at]!;
      if (tank < 0) return false;
    }
    return true;
  }
  if (policy === "longest-palindrome-substring-v1") {
    if (!record(input, ["text"]) || typeof input.text !== "string" ||
        input.text.length > 256 || !/^[a-z]*$/.test(input.text) ||
        typeof actual !== "string" || !input.text.includes(actual)) return false;
    const text = input.text;
    for (let left = 0, right = actual.length - 1; left < right; left++, right--)
      if (actual[left] !== actual[right]) return false;
    let longest = 0;
    for (let center = 0; center < text.length; center++) {
      for (const offset of [0, 1]) {
        let left = center, right = center + offset;
        while (left >= 0 && right < text.length && text[left] === text[right]) {
          longest = Math.max(longest, right - left + 1);
          left--; right++;
        }
      }
    }
    return actual.length === longest;
  }
  if (policy === "missing-binary-string-v1") {
    if (
      !record(input, ["words"]) ||
      !dense(input.words, 12) ||
      !input.words.length ||
      typeof actual !== "string"
    )
      return false;
    const n = input.words.length;
    if (
      !input.words.every(
        (w) => typeof w === "string" && w.length === n && /^[01]+$/.test(w),
      ) ||
      new Set(input.words).size !== n
    )
      return false;
    return (
      actual.length === n &&
      /^[01]+$/.test(actual) &&
      !input.words.includes(actual)
    );
  }
  return false;
}
