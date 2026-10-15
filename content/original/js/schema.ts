import metadata from "../../reference/neetcode-catalog.json";
import { currentPublicRevisions as revisions } from "../dsa/public-revisions";
export type Text = { en: string; vi: string };
export type Json =
  null | boolean | number | string | Json[] | { [key: string]: Json };
export const text = (en: string, vi: string): Text => ({ en, vi });
export const SEMANTIC_HARNESS_REVISION = "js-semantics-author-v1";
export const SEMANTIC_CLOCK_REVISION = "native-microtask-virtual-timer-v1";
export const SEMANTIC_LIMITS = Object.freeze({
  actions: 96,
  callbackEvents: 128,
  registeredTimers: 256,
  activeTimers: 64,
  pendingTasks: 64,
  horizonMs: 10000,
  delayMs: 1000,
  arrayLength: 64,
  objectProperties: 32,
  depth: 8,
  valueNodes: 2048,
  stringUnits: 256,
  callArguments: 64,
  callbackArity: 8,
  observedBytes: 65536,
  observedNodes: 12000,
  observedDepth: 32,
});
export type EntryPoint = {
  kind: "function" | "class" | "prototype" | "generator";
  name: string;
  signature: string;
};
export type SemanticExample = { setup: Text; calls: Text; observed: Text };
export const javascriptSlugs = metadata
  .filter((row) => row.topic === "JavaScript")
  .map((row) => row.slug);
export type SemanticProblem = {
  slug: string;
  revision: string;
  title: Text;
  topic: "JavaScript";
  difficulty: string;
  resources: typeof SEMANTIC_LIMITS;
  interface: "js-semantics-v1";
  entrypoint: EntryPoint;
  harness: {
    id: string;
    revision: typeof SEMANTIC_HARNESS_REVISION;
    clockRevision?: typeof SEMANTIC_CLOCK_REVISION;
  };
  statement: Text;
  constraints: Text;
  examples: SemanticExample[];
  hints: Text[];
  solution: Text;
  starters: Record<"javascript" | "typescript", string>;
  authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED";
  gradingAvailable: false;
};
/** Display-only starters/examples are never evaluated by an author or learner harness. */
export function semanticProblem(
  slug: string,
  viTitle: string,
  entrypoint: EntryPoint,
  statement: Text,
  constraints: Text,
  examples: SemanticExample[],
  hint: Text,
  solution: Text,
  starters: SemanticProblem["starters"],
  timed = false,
): SemanticProblem {
  const identity = metadata.find((row) => row.slug === slug);
  const revision = revisions[slug as keyof typeof revisions];
  if (
    !["function", "class", "prototype", "generator"].includes(
      entrypoint.kind,
    ) ||
    typeof entrypoint.name !== "string" ||
    !entrypoint.name.trim() ||
    typeof entrypoint.signature !== "string" ||
    !entrypoint.signature.trim() ||
    !slug.trim()
  )
    throw Error("INVALID_SEMANTIC_ENTRYPOINT");
  if (
    !identity ||
    identity.topic !== "JavaScript" ||
    !revision ||
    examples.length !== 3 ||
    [
      viTitle,
      statement.en,
      statement.vi,
      constraints.en,
      constraints.vi,
      hint.en,
      hint.vi,
      solution.en,
      solution.vi,
      starters.javascript,
      starters.typescript,
      ...examples.flatMap((e) => [
        e.setup.en,
        e.setup.vi,
        e.calls.en,
        e.calls.vi,
        e.observed.en,
        e.observed.vi,
      ]),
    ].some((s) => !s.trim())
  )
    throw Error("INCOMPLETE_SEMANTIC_DRAFT");
  return {
    slug,
    revision,
    title: text(identity.title, viTitle),
    topic: "JavaScript",
    difficulty: identity.difficulty,
    resources: SEMANTIC_LIMITS,
    interface: "js-semantics-v1",
    entrypoint,
    harness: {
      id: slug,
      revision: SEMANTIC_HARNESS_REVISION,
      ...(timed ? { clockRevision: SEMANTIC_CLOCK_REVISION } : {}),
    },
    statement,
    constraints: text(
      constraints.en +
        " Shared bounds: at most 96 control actions and 128 callback events; native input arrays have at most 64 elements, objects 32 own properties, depth 8, and the peak retained materialized input/callback graph 2048 nodes. Input strings have at most 256 well-formed UTF-16 units; numeric scalar inputs are safe integers within ±1000000; fractional numeric inputs are unsupported. Arguments are at most 64 per call, callback arity 0..8; arithmetic intermediates/results may exceed the input range but remain safe integers. Aggregate observations are limited to 64 KiB/12000 nodes/depth 32. Timed cases use integer times 0..10000ms, delays 0..1000ms (throttle 1..1000), at most 256 registered timers, 64 active timers and 64 pending tasks." +
        (timed
          ? " Timed clock: advancing first drains native microtasks to a trusted host-task boundary. Due timers run chronologically, with registration FIFO at equal deadlines; now is set to each callback deadline before it runs, followed by another full native checkpoint. New same-time timers join that FIFO. After due timers, now becomes the requested time before the external action. Date.now() and performance.now() expose this same virtual time. Backward, noninteger or out-of-horizon advances are invalid."
          : ""),
      constraints.vi +
        " Giới hạn chung: tối đa 96 thao tác điều khiển và 128 lượt callback; mảng giá trị đầu vào tối đa 64 phần tử, đối tượng 32 thuộc tính riêng, sâu 8, đồ thị giá trị đầu vào/callback được giữ đồng thời tối đa 2048 nút. Chuỗi đầu vào tối đa 256 đơn vị UTF-16 hợp lệ; giá trị số đầu vào là số nguyên an toàn trong ±1000000; không hỗ trợ số có phần lẻ. Mỗi lần gọi tối đa 64 đối số, arity callback 0..8; số trung gian/kết quả có thể vượt miền đầu vào nhưng vẫn là số nguyên an toàn. Tổng quan sát tối đa 64KiB/12000 nút/sâu 32. Ca có thời gian dùng mốc nguyên 0..10000ms, trễ 0..1000ms (throttle 1..1000), tối đa 256 timer đã đặt, 64 timer hoạt động và 64 tác vụ đang chờ." +
        (timed
          ? " Đồng hồ của ca thời gian: trước khi tiến, xả microtask thật đến ranh giới tác vụ host đáng tin. Timer đến hạn chạy theo thời gian, cùng hạn theo thứ tự đăng ký; đặt now bằng hạn của callback trước khi chạy, rồi xả hết microtask ở checkpoint kế. Timer mới cùng thời điểm vào cuối hàng đó. Sau các timer đến hạn, đặt now bằng mốc yêu cầu rồi mới làm thao tác ngoài. Date.now() và performance.now() cùng trả thời gian ảo này. Không chấp nhận tiến lùi, mốc không nguyên hay ngoài chân trời."
          : ""),
    ),
    examples,
    hints: [hint],
    solution,
    starters,
    authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED",
    gradingAvailable: false,
  };
}
/** Bounded observer records, created by the trusted driver from real calls, never candidate supplied. */
export type Observation = {
  tag:
    | "return"
    | "undefined"
    | "throw"
    | "callback"
    | "identity"
    | "descriptor"
    | "iterator"
    | "promise"
    | "state";
  label: string;
  value?: Json;
};
// Control action arrays allow96 entries; native value arrays allow64. valueNodes bounds the peak retained materialized value graph per case, not cumulative transient allocations. Observer records have their separate aggregate cap.
export type ValueDescriptor =
  | { kind: "undefined" }
  | { kind: "scalar"; value: null | boolean | number | string }
  | { kind: "array"; items: ValueDescriptor[]; handle?: string }
  | { kind: "object"; entries: [string, ValueDescriptor][]; handle?: string }
  | { kind: "ref"; handle: string }
  | {
      kind: "fixture";
      id:
        | "error-a"
        | "error-b"
        | "receiver-a"
        | "receiver-b"
        | "callback-sum"
        | "constructor-base"
        | "constructor-child"
        | "deferred-a";
    };
