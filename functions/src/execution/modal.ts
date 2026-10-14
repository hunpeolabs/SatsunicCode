import type { ModalClientParams, SandboxCreateParams } from "modal";

export const MODAL_SDK_VERSION = "0.11.0";
const API_ORIGIN = "https://api.modal.com:443";
type Middleware = NonNullable<ModalClientParams["grpcMiddleware"]>[number];

/** Provider names allow at most64 characters; retain the full digest in our ledger. */
export function modalSandboxName(dispatchDigest: string) {
  if (!/^[a-f0-9]{64}$/.test(dispatchDigest))
    throw Error("INVALID_DISPATCH_ID");
  return `dsa-${dispatchDigest.slice(0, 60)}`;
}

/** Preserve a useful category without copying remote bodies, source, URLs or credentials. */
export function modalFailureCategory(error: unknown) {
  try {
    const code =
      error !== null && typeof error === "object"
        ? Reflect.get(error, "code")
        : undefined;
    if (
      typeof code === "number" &&
      Number.isInteger(code) &&
      code >= 1 &&
      code <= 16
    )
      return `GRPC_${code}`;
  } catch {
    // Error inspection must not interrupt receipt/budget preservation.
  }
  return "UNCLASSIFIED_PROVIDER_FAILURE";
}

/** SDK0.11.0 ignores constructor retries/timeout; enforce both at the transport boundary. */
export function boundedModalTransport(deadlineMs: number): Middleware {
  if (!Number.isSafeInteger(deadlineMs) || deadlineMs <= Date.now())
    throw Error("INVALID_PROVIDER_DEADLINE");
  return async function* (call, options) {
    const remaining = Math.min(60000, deadlineMs - Date.now());
    if (remaining <= 0) throw Error("PROVIDER_DEADLINE");
    const signal = AbortSignal.timeout(remaining);
    const boundedOptions = {
      ...options,
      retries: 0,
      timeoutMs: remaining,
      signal: options.signal
        ? AbortSignal.any([options.signal, signal])
        : signal,
    };
    return yield* call.next(call.request, boundedOptions);
  };
}

/** Credentials are injected by an approved secret mechanism, never obtained from ambient config. */
export async function openModalClient(
  credentials: { tokenId: string; tokenSecret: string },
  deadlineMs: number,
) {
  // The SDK reads its config at module import, even with explicit credentials.
  if (
    process.env.MODAL_CONFIG_PATH !== "/dev/null" ||
    (process.env.MODAL_SERVER_URL &&
      process.env.MODAL_SERVER_URL !== API_ORIGIN) ||
    (process.env.MODAL_SANDBOX_V2 &&
      !["1", "true"].includes(process.env.MODAL_SANDBOX_V2)) ||
    !/^ak-[A-Za-z0-9_-]{10,200}$/.test(credentials.tokenId) ||
    !/^as-[A-Za-z0-9_-]{10,200}$/.test(credentials.tokenSecret)
  )
    throw Error("UNSAFE_PROVIDER_CONFIGURATION");
  const middleware = boundedModalTransport(deadlineMs);
  const { ModalClient } = await import("modal");
  const client = new ModalClient({
    ...credentials,
    environment: "main",
    maxThrottleWaitSecs: 0,
    grpcMiddleware: [middleware],
    // SDK diagnostics can contain credential IDs, source or remote error bodies.
    logger: { debug() {}, info() {}, warn() {}, error() {} },
    logLevel: "error",
  });
  if (
    client.version() !== MODAL_SDK_VERSION ||
    client.profile.serverUrl !== API_ORIGIN ||
    client.profile.sandboxV2 !== true
  ) {
    client.close();
    throw Error("UNSAFE_PROVIDER_CONFIGURATION");
  }
  return client;
}

/** Fixed policy for a prebuilt, independently qualified image; no caller-supplied command/options. */
export function modalSandboxParams(
  dispatchDigest: string,
): SandboxCreateParams {
  return {
    name: modalSandboxName(dispatchDigest),
    runtime: "gvisor",
    cpu: 1,
    cpuLimit: 1,
    memoryMiB: 512,
    memoryLimitMiB: 512,
    timeoutMs: 60000,
    idleTimeoutMs: 15000,
    command: ["/opt/satscode/entrypoint"],
    workdir: "/tmp",
    blockNetwork: true,
    i6pn: false,
    includeOidcIdentityToken: false,
    experimentalEnableSnapshot: false,
    verbose: false,
  };
}

/** Treat ALL returned bytes as untrusted. This does not produce a grader verdict. */
export async function boundedModalOutput(
  stdout: ReadableStream<string | Uint8Array>,
  stderr: ReadableStream<string | Uint8Array>,
  deadlineMs: number,
  maxBytes = 65536,
) {
  const remaining = deadlineMs - Date.now();
  if (
    !Number.isSafeInteger(deadlineMs) ||
    remaining <= 0 ||
    remaining > 120000 ||
    !Number.isSafeInteger(maxBytes) ||
    maxBytes < 1 ||
    maxBytes > 65536
  )
    throw Error("INVALID_OUTPUT_POLICY");
  let bytes = 0;
  let stop!: (reason: Error) => void;
  const stopped = new Promise<never>((_, reject) => {
    stop = reject;
  });
  // Both reader acquisitions can fail before either read race observes this promise.
  void stopped.catch(() => {});
  const timer = setTimeout(() => stop(Error("PROVIDER_DEADLINE")), remaining);
  const encoder = new TextEncoder();
  async function consume(stream: ReadableStream<string | Uint8Array>) {
    let reader: ReadableStreamDefaultReader<string | Uint8Array> | undefined;
    const decoder = new TextDecoder();
    let output = "";
    try {
      reader = stream.getReader();
      for (;;) {
        const part = await Promise.race([reader.read(), stopped]);
        if (part.done) return output + decoder.decode();
        const chunk =
          typeof part.value === "string"
            ? encoder.encode(part.value)
            : part.value;
        bytes += chunk.byteLength;
        if (bytes > maxBytes) throw Error("OUTPUT_LIMIT");
        output += decoder.decode(chunk, { stream: true });
      }
    } catch (error) {
      stop(Error("OUTPUT_INTERRUPTED"));
      throw error;
    } finally {
      // Cancellation must not turn an output/deadline failure into an unbounded wait.
      void reader?.cancel().catch(() => {});
      try {
        reader?.releaseLock();
      } catch {
        /* pending read is cancelled above */
      }
    }
  }
  try {
    const [out, err] = await Promise.all([consume(stdout), consume(stderr)]);
    return { stdout: out, stderr: err, bytes };
  } finally {
    clearTimeout(timer);
  }
}
