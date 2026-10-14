import { afterEach, describe, expect, it, vi } from "vitest";
import { ClientError, Status } from "nice-grpc";
import {
  boundedModalOutput,
  boundedModalTransport,
  modalFailureCategory,
  modalSandboxName,
  modalSandboxParams,
  openModalClient,
} from "../../functions/src/execution/modal";

afterEach(() => vi.unstubAllEnvs());
const quiet = { debug() {}, info() {}, warn() {}, error() {} };
describe("Modal adapter boundaries; no credentials or provider I/O", () => {
  it("keeps provider names within64 characters and never records remote error bodies", () => {
    const digest = "a".repeat(64);
    expect(modalSandboxName(digest)).toHaveLength(64);
    expect(modalSandboxParams(digest).name).toBe(modalSandboxName(digest));
    expect(() => modalSandboxName("../user")).toThrow("INVALID_DISPATCH_ID");
    expect(
      modalFailureCategory({ code: 3, details: "private remote body" }),
    ).toBe("GRPC_3");
    for (const code of ["3", 0, 17, 1.5, undefined])
      expect(modalFailureCategory({ code })).toBe(
        "UNCLASSIFIED_PROVIDER_FAILURE",
      );
    expect(modalFailureCategory(Error("private remote body"))).toBe(
      "UNCLASSIFIED_PROVIDER_FAILURE",
    );
    expect(
      modalFailureCategory({
        get code() {
          throw Error("private remote body");
        },
      }),
    ).toBe("UNCLASSIFIED_PROVIDER_FAILURE");
  });
  it("forces zero retries through the installed SDK's actual retry middleware", async () => {
    vi.stubEnv("MODAL_CONFIG_PATH", "/dev/null");
    vi.stubEnv("MODAL_SERVER_URL", "https://api.modal.com:443");
    const { ModalClient } = await import("modal");
    const client = new ModalClient({
      tokenId: "ak-test-dummy-only",
      tokenSecret: "as-test-dummy-only",
      cpClient: {} as never,
      maxThrottleWaitSecs: 0,
      logger: quiet,
    });
    // Test the pinned implementation without a channel, RPC, real key or private API request.
    const retry = Reflect.get(client, "retryMiddleware").call(client);
    const next = vi.fn(async function* (
      _request: unknown,
      _options: Record<string, unknown>,
    ) {
      throw new ClientError("/test", Status.UNAVAILABLE, "synthetic");
    });
    const call = {
      request: {},
      requestStream: false,
      responseStream: false,
      method: { path: "/test" },
      next,
    };
    await expect(
      retry(call, { retries: 1, baseDelay: 0 }).next(),
    ).rejects.toThrow("synthetic");
    expect(next).toHaveBeenCalledTimes(2);
    next.mockClear();
    const bounded = boundedModalTransport(Date.now() + 5000);
    const outer = Reflect.apply(bounded, null, [
      {
        ...call,
        next: (request: unknown, options: unknown) =>
          retry({ ...call, request }, options),
      },
      { retries: 99, timeoutMs: 999999 },
    ]);
    await expect(outer.next()).rejects.toThrow("synthetic");
    expect(next).toHaveBeenCalledTimes(1);
    const options = next.mock.calls[0]?.[1] as unknown as {
      timeoutMs: number;
      signal: AbortSignal;
    };
    expect(options.timeoutMs).toBeGreaterThan(0);
    expect(options.timeoutMs).toBeLessThanOrEqual(5000);
    expect(options.signal).toBeInstanceOf(AbortSignal);
    client.close();
  });
  it("rejects ambient config, endpoint/backend changes and expired authority before importing a client", async () => {
    const credentials = {
      tokenId: "ak-test-dummy-only",
      tokenSecret: "as-test-dummy-only",
    };
    vi.stubEnv("MODAL_CONFIG_PATH", "/private/unsafe-config");
    await expect(
      openModalClient(credentials, Date.now() + 5000),
    ).rejects.toThrow("UNSAFE_PROVIDER_CONFIGURATION");
    vi.stubEnv("MODAL_CONFIG_PATH", "/dev/null");
    vi.stubEnv("MODAL_SERVER_URL", "https://elsewhere.invalid");
    await expect(
      openModalClient(credentials, Date.now() + 5000),
    ).rejects.toThrow("UNSAFE_PROVIDER_CONFIGURATION");
    vi.stubEnv("MODAL_SERVER_URL", "https://api.modal.com:443");
    vi.stubEnv("MODAL_SANDBOX_V2", "false");
    await expect(
      openModalClient(credentials, Date.now() + 5000),
    ).rejects.toThrow("UNSAFE_PROVIDER_CONFIGURATION");
    expect(() => boundedModalTransport(Date.now() - 1)).toThrow(
      "INVALID_PROVIDER_DEADLINE",
    );
  });
  it("pins isolation and both reservation/hard resource limits without source, secret, mount or tunnel options", () => {
    const params = modalSandboxParams("a".repeat(64));
    expect(params).toMatchObject({
      runtime: "gvisor",
      cpu: 1,
      cpuLimit: 1,
      memoryMiB: 512,
      memoryLimitMiB: 512,
      timeoutMs: 60000,
      blockNetwork: true,
      i6pn: false,
      includeOidcIdentityToken: false,
      experimentalEnableSnapshot: false,
    });
    expect(params.command).toEqual(["/opt/satscode/entrypoint"]);
    for (const key of [
      "env",
      "secrets",
      "volumes",
      "cloudBucketMounts",
      "gpu",
      "proxy",
      "encryptedPorts",
      "unencryptedPorts",
      "outboundCidrAllowlist",
      "experimentalOptions",
    ])
      expect(params).not.toHaveProperty(key);
    expect(() => modalSandboxParams("../user")).toThrow("INVALID_DISPATCH_ID");
  });
  it("bounds combined stdout/stderr by UTF8 bytes rather than character count", async () => {
    const stream = (chunks: string[]) =>
      new ReadableStream<string>({
        start(c) {
          for (const chunk of chunks) c.enqueue(chunk);
          c.close();
        },
      });
    await expect(
      boundedModalOutput(stream(["éé"]), stream(["abc"]), Date.now() + 500, 6),
    ).rejects.toThrow("OUTPUT_LIMIT");
    await expect(
      boundedModalOutput(stream(["éé"]), stream(["ab"]), Date.now() + 500, 6),
    ).resolves.toEqual({ stdout: "éé", stderr: "ab", bytes: 6 });
  });
  it("interrupts stalled streams and cancels both readers on a deadline", async () => {
    const cancelled = vi.fn();
    const stream = () => new ReadableStream<string>({ cancel: cancelled });
    await expect(
      boundedModalOutput(stream(), stream(), Date.now() + 25),
    ).rejects.toThrow("PROVIDER_DEADLINE");
    expect(cancelled).toHaveBeenCalledTimes(2);
  });
  it("cancels the sibling stream when reader acquisition fails", async () => {
    for (const lockedStdout of [true, false]) {
      const locked = new ReadableStream<string>();
      const externalReader = locked.getReader();
      const cancelled = vi.fn();
      const stalled = new ReadableStream<string>({ cancel: cancelled });
      try {
        await expect(
          boundedModalOutput(
            lockedStdout ? locked : stalled,
            lockedStdout ? stalled : locked,
            Date.now() + 5000,
          ),
        ).rejects.toBeInstanceOf(TypeError);
        // The stalled sibling is cancelled immediately, without waiting for its deadline.
        expect(cancelled).toHaveBeenCalledTimes(1);
      } finally {
        externalReader.releaseLock();
      }
    }
  });
  it("handles the stop signal when both streams are already locked", async () => {
    const stdout = new ReadableStream<string>();
    const stderr = new ReadableStream<string>();
    const readers = [stdout.getReader(), stderr.getReader()];
    try {
      await expect(
        boundedModalOutput(stdout, stderr, Date.now() + 5000),
      ).rejects.toBeInstanceOf(TypeError);
      // Vitest also fails this test/run for any unhandled shared-stop rejection.
      await new Promise((resolve) => setTimeout(resolve, 0));
    } finally {
      for (const reader of readers) reader.releaseLock();
    }
  });
});
