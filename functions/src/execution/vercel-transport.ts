import { createHash } from "node:crypto";
import { z } from "zod/v3";

export const VERCEL_SANDBOX_SDK_VERSION = "3.8.0" as const;
const operation = z.enum(["CREATE", "START", "INPUT_PROBE", "INPUT_WRITE", "INPUT_EOF", "READ", "READ_FILE", "STOP"]);
const requestSchema = z.object({ operation, url: z.string().max(2048),
  bodyHash: z.string().regex(/^[a-f0-9]{64}$/).optional() }).strict();
const configSchema = z.object({ teamId: z.string().regex(/^team_[a-zA-Z0-9_-]{1,100}$/),
  projectId: z.string().regex(/^prj_[a-zA-Z0-9_-]{1,100}$/),
  mode: z.enum(["READ_ONLY", "FENCED_MUTATION"]), deadlineMs: z.number().int().positive(),
  maxResponseBytes: z.number().int().min(1).max(1048576),
  requests: z.array(requestSchema).min(1).max(8) }).strict();
export type VercelRequestPlan = z.infer<typeof configSchema>;
const abortError = (code: string) => Object.assign(new Error(code), { name: "AbortError" });
export const vercelRequestBodyHash = (raw: string) => createHash("sha256").update(raw, "utf8").digest("hex");

/** SDK transport restriction ONLY, not financial/dispatch authority. The caller
 * must already consume the independent durable CREATE/START/INPUT/STOP fence.
 * This function neither reads credentials nor starts a request on construction.
 * Its captured fetch must be threaded through every live SDK handle; deserialized
 * handles that reconstruct an ambient client are never accepted by the adapter. */
export function createVercelPinnedFetch(raw: VercelRequestPlan,
  network: typeof globalThis.fetch, clock: () => number = Date.now) {
  const plan = configSchema.parse(raw), opened = clock();
  if (!Number.isSafeInteger(opened) || !Number.isSafeInteger(plan.deadlineMs) ||
      opened < 1 || plan.deadlineMs <= opened || plan.deadlineMs - opened > 60000)
    throw Error("INVALID_VERCEL_DEADLINE");
  const seen = new Set<string>();
  for (const step of plan.requests) {
    const url = new URL(step.url);
    if (url.origin !== "https://vercel.com" || url.username || url.password || url.hash ||
        !url.pathname.startsWith("/api/v") || url.searchParams.getAll("teamId").length !== 1 ||
        url.searchParams.get("teamId") !== plan.teamId ||
        url.searchParams.getAll("projectId").length > 1 ||
        (url.searchParams.has("projectId") && url.searchParams.get("projectId") !== plan.projectId) ||
        url.searchParams.getAll("project").length > 1 ||
        (url.searchParams.has("project") && url.searchParams.get("project") !== plan.projectId) ||
        url.searchParams.getAll("resume").length > 1 ||
        (url.searchParams.has("resume") && url.searchParams.get("resume") !== "false"))
      throw Error("INVALID_VERCEL_REQUEST_SCOPE");
    const sid="[a-zA-Z0-9_-]{1,128}",base="^/api/v2/sandboxes/sessions/"+sid;
    const validEndpoint = step.operation === "CREATE" ? url.pathname === "/api/v3/sandboxes" :
      step.operation === "START" ? new RegExp(base+"/cmd$").test(url.pathname) :
      ["INPUT_PROBE","INPUT_WRITE","INPUT_EOF"].includes(step.operation) ?
        new RegExp(base+"/cmd/"+sid+"/stdin$").test(url.pathname) :
      step.operation === "STOP" ? new RegExp(base+"/stop$").test(url.pathname) :
      step.operation === "READ_FILE" ? new RegExp(base+"/fs/read$").test(url.pathname) :
        new RegExp(base+"(?:/cmd/"+sid+"(?:/logs)?)?$").test(url.pathname) ||
        /^\/api\/v2\/sandboxes\/[^/]+$/.test(url.pathname) || url.pathname === "/api/v2/sandboxes";
    if(!validEndpoint)throw Error("VERCEL_OPERATION_ENDPOINT_MISMATCH");
    if(step.operation==="READ"&&url.pathname==="/api/v2/sandboxes"){
      const limit=Number(url.searchParams.get("limit")),prefix=url.searchParams.get("namePrefix");
      if(url.searchParams.get("project")!==plan.projectId||!Number.isInteger(limit)||limit<1||limit>2||
        !prefix||!/^dsa-[a-f0-9]{16,59}$/.test(prefix))throw Error("VERCEL_UNSCOPED_LOOKUP_FORBIDDEN");
    }
    if (step.operation === "READ") {
      if (step.bodyHash !== undefined) throw Error("INVALID_VERCEL_READ");
      // Named sandbox lookup can resume; require the explicit no-resume query.
      if (/^\/api\/v2\/sandboxes\/[^/]+$/.test(url.pathname) &&
          !["sessions", "snapshots"].includes(url.pathname.split("/").at(-1)!) &&
          url.searchParams.get("resume") !== "false") throw Error("VERCEL_RESUME_FORBIDDEN");
    } else if (step.operation === "READ_FILE") {
      if (!step.bodyHash || !/^\/api\/v2\/sandboxes\/sessions\/[a-zA-Z0-9_-]{1,128}\/fs\/read$/.test(url.pathname))
        throw Error("INVALID_VERCEL_FILE_READ");
    } else {
      // One logical INPUT delivery may contain up to four distinct512KiB SDK
      // chunks. The owning fence binds the complete payload and exact sequence;
      // an internal resend has the same body/offset hash and is never authorized.
      const identity=step.operation==="INPUT_WRITE"?step.operation+":"+step.bodyHash:step.operation;
      if (plan.mode !== "FENCED_MUTATION" || !step.bodyHash || seen.has(identity))
        throw Error("INVALID_VERCEL_MUTATION_PLAN");
      seen.add(identity);
    }
    step.url = url.href;
  }
  if(plan.requests.filter(step=>step.operation==="INPUT_WRITE").length>4)throw Error("VERCEL_INPUT_CHUNK_LIMIT");
  let next = 0, closed = false;
  const active = new Set<AbortController>();
  const stop = () => { closed = true; for (const controller of active) controller.abort(abortError("VERCEL_BOUNDARY_CLOSED")); };
  const fail = (code: string): never => { stop(); throw abortError(code); };
  const fetch: typeof globalThis.fetch = async (input, init) => {
    const observed = clock();
    if (closed || !Number.isSafeInteger(observed) || observed < opened || observed >= plan.deadlineMs)
      return fail("VERCEL_BOUNDARY_EXPIRED");
    const step = plan.requests[next];
    if (!step || !(typeof input === "string" || input instanceof URL)) return fail("VERCEL_REQUEST_REPLAY");
    let url: URL;
    try { url = new URL(String(input)); } catch { return fail("INVALID_VERCEL_REQUEST"); }
    const method = (init?.method ?? "GET").toUpperCase();
    const body = step.operation === "STOP" && init?.body == null ? "" : init?.body;
    if (url.href !== step.url || method !== (step.operation === "READ" ? "GET" : "POST") ||
        (step.operation === "READ" ? init?.body != null :
          typeof body !== "string" || Buffer.byteLength(body, "utf8") > 2097152 ||
          vercelRequestBodyHash(body) !== step.bodyHash)) return fail("VERCEL_REQUEST_MISMATCH");
    if (init?.signal?.aborted) return fail("VERCEL_REQUEST_ABORTED");
    // Consume synchronously BEFORE the first fallible I/O; retries cannot resend.
    next++;
    const controller = new AbortController(); active.add(controller);
    const onAbort = () => controller.abort(abortError("VERCEL_REQUEST_ABORTED"));
    init?.signal?.addEventListener("abort", onAbort, { once: true });
    const timer = setTimeout(() => controller.abort(abortError("VERCEL_REQUEST_DEADLINE")), plan.deadlineMs - clock());
    timer.unref?.();
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    let rejectAbort: () => void = () => undefined;
    const aborted = new Promise<never>((_, reject) => {
      rejectAbort = () => reject(abortError("VERCEL_REQUEST_ABORTED"));
      controller.signal.addEventListener("abort", rejectAbort, { once: true });
    });
    try {
      const response = await Promise.race([network(input, { ...init, signal: controller.signal, redirect: "error" }), aborted]);
      const chunks: Uint8Array[] = []; let bytes = 0;
      if (response.body) {
        reader = response.body.getReader();
        for (;;) {
          const item = await Promise.race([reader.read(), aborted]);
          if (item.done) break;
          bytes += item.value.byteLength;
          if (bytes > plan.maxResponseBytes) return fail("VERCEL_RESPONSE_TOO_LARGE");
          chunks.push(item.value.slice());
        }
      }
      const completed = clock();
      if (controller.signal.aborted || !Number.isSafeInteger(completed) || completed < opened || completed >= plan.deadlineMs)
        return fail("VERCEL_REQUEST_DEADLINE");
      const result = new Response(response.body === null ? null : Buffer.concat(chunks),
        { status: response.status, statusText: response.statusText, headers: response.headers });
      Object.defineProperty(result, "url", { value: response.url });
      return result;
    } catch { return fail("VERCEL_REQUEST_UNCERTAIN"); }
    finally {
      clearTimeout(timer); init?.signal?.removeEventListener("abort", onAbort);
      controller.signal.removeEventListener("abort", rejectAbort); active.delete(controller);
      if (reader) {
        void reader.cancel().catch(() => undefined);
        try { reader.releaseLock(); } catch { /* Do not replace the sanitized uncertainty category. */ }
      }
    }
  };
  return Object.freeze({ fetch, close: stop, observation: () => Object.freeze({ consumedRequests: next,
    plannedRequests: plan.requests.length, closed }) });
}
