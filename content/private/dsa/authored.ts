import { mathGeometryKits } from "./math-geometry";
import { greedyBitKits } from "./greedy-bit";
import { triesHeapKits } from "./tries-heap";
import { backtrackingIntervalsKits } from "./backtracking-intervals";
import { graphsAKits } from "./graphs-a";
import { graphsBKits } from "./graphs-b";
import { dp1dKits } from "./dp-1d";
import { dp2dKits } from "./dp-2d";
import { authoredProblems } from "../../original/dsa/authored";
import { arraysAKits } from "./arrays-a";
import { arraysBKits } from "./arrays-b";
import { arraysCKits } from "./arrays-c";
import { twoPointerKits } from "./two-pointers";
import { slidingWindowKits } from "./sliding-window";
import { stackKits } from "./stack";
import { binarySearchKits } from "./binary-search";
import { linkedListKits } from "./linked-list";
import { treesAKits } from "./trees-a";
import { treesBKits } from "./trees-b";

// Trusted author tooling only; never a public registry or deployed hidden suite.
export const authoredKits = [
  ...arraysAKits,
  ...arraysBKits,
  ...arraysCKits,
  ...twoPointerKits,
  ...slidingWindowKits,
  ...stackKits,
  ...binarySearchKits,
  ...linkedListKits,
  ...treesAKits,
  ...treesBKits,
  ...triesHeapKits,
  ...backtrackingIntervalsKits,
  ...graphsAKits,
  ...graphsBKits,
  ...dp1dKits,
  ...dp2dKits,
  ...mathGeometryKits,
  ...greedyBitKits,
];
if (
  authoredKits.length !== authoredProblems.length ||
  authoredKits.some((kit, i) => kit.slug !== authoredProblems[i]?.slug)
)
  throw Error("AUTHOR_KIT_IDENTITY_MISMATCH");
