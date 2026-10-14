import { mathGeometry } from "./math-geometry";
import { greedyBit } from "./greedy-bit";
import { triesHeap } from "./tries-heap";
import { backtrackingIntervals } from "./backtracking-intervals";
import { graphsA } from "./graphs-a";
import { graphsB } from "./graphs-b";
import { dp1d } from "./dp-1d";
import { dp2d } from "./dp-2d";
import { arraysA } from "./arrays-a";
import { arraysB } from "./arrays-b";
import { arraysC } from "./arrays-c";
import { twoPointers } from "./two-pointers";
import { slidingWindow } from "./sliding-window";
import { stack } from "./stack";
import { binarySearch } from "./binary-search";
import { linkedList } from "./linked-list";
import { treesA } from "./trees-a";
import { treesB } from "./trees-b";

// Explicit authored membership. Metadata and stable identity mappings do not fill gaps.
export const authoredProblems = [
  ...arraysA,
  ...arraysB,
  ...arraysC,
  ...twoPointers,
  ...slidingWindow,
  ...stack,
  ...binarySearch,
  ...linkedList,
  ...treesA,
  ...treesB,
  ...triesHeap,
  ...backtrackingIntervals,
  ...graphsA,
  ...graphsB,
  ...dp1d,
  ...dp2d,
  ...mathGeometry,
  ...greedyBit,
];
if (
  new Set(authoredProblems.map((p) => p.slug)).size !== authoredProblems.length
)
  throw Error("DUPLICATE_AUTHORED_PROBLEM");
