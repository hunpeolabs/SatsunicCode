import { describe, expect, it, vi } from "vitest";
import { collectBinaryOutput } from "../../functions/src/execution/provider-output";
import { parseCandidateJson } from "../../functions/src/execution/json-grader";
const stream = (parts: Uint8Array[]) => new ReadableStream<Uint8Array>({
  start(controller) { for (const part of parts) controller.enqueue(part); controller.close(); },
});
const empty = () => stream([]);
describe("Binary provider transport; synthetic streams and no provider calls", () => {
  it("preserves split UTF-8 and malformed bytes for the fatal candidate parser", async () => {
    const result = await collectBinaryOutput(stream([new Uint8Array([34,195]), new Uint8Array([169,34])]), empty(), Date.now()+1000);
    expect(parseCandidateJson(result.stdout)).toBe("é");
    const invalid = await collectBinaryOutput(stream([new Uint8Array([34,255,34])]), empty(), Date.now()+1000);
    expect([...invalid.stdout]).toEqual([34,255,34]);
    expect(() => parseCandidateJson(invalid.stdout)).toThrow();
    const truncated = await collectBinaryOutput(stream([new Uint8Array([34,195])]), empty(), Date.now()+1000);
    expect(() => parseCandidateJson(truncated.stdout)).toThrow();
  });
  it("shares the byte cap across stdout and stderr at the exact boundary", async () => {
    const part = new Uint8Array([1,2,3]);
    await expect(collectBinaryOutput(stream([part]), stream([part]), Date.now()+1000, 6)).resolves.toMatchObject({bytes:6});
    await expect(collectBinaryOutput(stream([part]), stream([part]), Date.now()+1000, 5)).rejects.toThrow("OUTPUT_LIMIT");
  });
  it("rejects text streams instead of silently re-encoding damaged text", async () => {
    const text = new ReadableStream({start(c){c.enqueue("�");c.close();}});
    await expect(collectBinaryOutput(text as unknown as ReadableStream<Uint8Array>, empty(), Date.now()+1000)).rejects.toThrow("NON_BINARY_OUTPUT");
  });
  it("cancels stalled siblings on timeout without waiting for remote cancellation", async () => {
    const cancel = vi.fn(() => new Promise<void>(()=>{}));
    const stalled = () => new ReadableStream<Uint8Array>({cancel});
    await expect(collectBinaryOutput(stalled(), stalled(), Date.now()+25)).rejects.toThrow("PROVIDER_DEADLINE");
    expect(cancel).toHaveBeenCalledTimes(2);
  });
  it("cancels an unlocked sibling when either reader is already locked", async () => {
    for (const left of [true,false]) {
      const locked = new ReadableStream<Uint8Array>(); const reader=locked.getReader();
      const cancel=vi.fn(); const other=new ReadableStream<Uint8Array>({cancel});
      try { await expect(collectBinaryOutput(left?locked:other,left?other:locked,Date.now()+1000)).rejects.toBeInstanceOf(TypeError);expect(cancel).toHaveBeenCalledTimes(1); }
      finally {reader.releaseLock();}
    }
  });
  it("bounds empty-chunk floods even when promise microtasks starve timers", async () => {
    const cancel=vi.fn();
    const flood=new ReadableStream<Uint8Array>({pull(c){c.enqueue(new Uint8Array());},cancel});
    await expect(collectBinaryOutput(flood,empty(),Date.now()+10000)).rejects.toThrow("OUTPUT_CHUNK_LIMIT");
    expect(cancel).toHaveBeenCalledTimes(1);
  });
  it("rejects invalid policies before acquiring a reader", async () => {
    for(const limit of [0,-1,65537,1.5]) await expect(collectBinaryOutput(empty(),empty(),Date.now()+1000,limit)).rejects.toThrow("INVALID_OUTPUT_POLICY");
    await expect(collectBinaryOutput(empty(),empty(),Date.now()-1)).rejects.toThrow("INVALID_OUTPUT_POLICY");
  });
});

import { collectFramedOutput, FRAMED_OUTPUT_LIMITS } from "../../functions/src/execution/provider-output";
import { decodeJsonRunnerFrame } from "../../functions/src/execution/runner-protocol";

// Owned data only: independent fixture construction, no learner/compiler/provider work.
function maximumFrame() {
  const bytes = new Uint8Array(67600), view = new DataView(bytes.buffer);
  bytes.set([68, 83, 65, 74, 48, 48, 48, 49]);
  view.setUint16(8, 256);
  for (let i = 0, at = 16; i < 256; i++, at += 264) {
    view.setUint16(at, i); view.setUint16(at + 2, 0); view.setUint32(at + 4, 256);
    bytes.fill(97, at + 8, at + 264); bytes[at + 8] = 34; bytes[at + 263] = 34;
  }
  return { bytes, schedule: Array.from({ length: 256 }, (_, i) => `case-${String(i).padStart(4, "0")}`) };
}
function sequenced(parts: Iterable<Uint8Array>, cancel = vi.fn()) {
  const iterator = parts[Symbol.iterator]();
  return new ReadableStream<Uint8Array>({
    pull(controller) { const next = iterator.next(); if (next.done) controller.close(); else controller.enqueue(next.value); },
    cancel,
  }, { highWaterMark: 0 });
}
function* pieces(bytes: Uint8Array, empties = 0): Generator<Uint8Array> {
  for (let i = 0; i < bytes.length; i++) {
    if (i < empties) yield new Uint8Array();
    yield bytes.subarray(i, i + 1);
  }
}
function* repeated(size: number, count: number): Generator<Uint8Array> {
  for (let i = 0; i < count; i++) yield new Uint8Array(size);
}
describe("Fixed framed provider transport; owned synthetic streams only", () => {
  it("accepts the maximum valid frame coalesced and in exactly 67600 one-byte chunks", async () => {
    const fixture = maximumFrame();
    expect(fixture.bytes.byteLength).toBe(67600);
    const coalesced = await collectFramedOutput(stream([fixture.bytes]), empty(), Date.now() + 10000);
    const segmented = await collectFramedOutput(sequenced(pieces(fixture.bytes)), empty(), Date.now() + 10000);
    expect(segmented).toEqual(coalesced); expect(segmented.bytes).toBe(67600);
    const decoded = decodeJsonRunnerFrame(segmented.stdout, fixture.schedule, segmented.stderr);
    expect(decoded).toEqual(decodeJsonRunnerFrame(coalesced.stdout, fixture.schedule, coalesced.stderr));
    expect(decoded.outputs).toHaveLength(256); expect(decoded.payloadByteLength).toBe(65536);
    for (const output of decoded.outputs) {
      expect(output.exitCode).toBe(0); expect(output.stdout.byteLength).toBe(256);
      expect(parseCandidateJson(output.stdout)).toBe("a".repeat(254));
    }
  });
  it("accepts 67600 nonempty plus 4096 empty chunks shared across both streams", async () => {
    const fixture = maximumFrame();
    const result = await collectFramedOutput(sequenced(pieces(fixture.bytes, 2048)),
      sequenced(repeated(0, 2048)), Date.now() + 10000);
    expect(result.stdout).toEqual(fixture.bytes); expect(result.stderr.byteLength).toBe(0);
    expect(result.bytes).toBe(67600);
    expect(decodeJsonRunnerFrame(result.stdout, fixture.schedule, result.stderr).outputs).toHaveLength(256);
    expect(FRAMED_OUTPUT_LIMITS).toEqual({ bytes: 67600, nonemptyChunks: 67600, emptyChunks: 4096, totalChunks: 71696 });
  });
  it("retains the raw profile's exact 65536-total-chunk boundary", async () => {
    await expect(collectBinaryOutput(sequenced(repeated(0, 65536)), empty(), Date.now() + 10000)).resolves.toMatchObject({ bytes: 0 });
    await expect(collectBinaryOutput(sequenced(repeated(0, 65537)), empty(), Date.now() + 10000)).rejects.toThrow("OUTPUT_CHUNK_LIMIT");
  });
  it("rejects the first excess chunk in each framed profile, cancelling active siblings", async () => {
    const overflow = [repeated(0, 4097), repeated(1, 67601), (function* () {
      yield* repeated(1, 67600); yield* repeated(0, 4097);
    })()];
    for (const sequence of overflow) {
      const cancelLeft = vi.fn(), cancelRight = vi.fn();
      const iterator = sequence[Symbol.iterator]();
      // Keep both streams open; the boundary failure, rather than closure, must cancel them.
      const source = new ReadableStream<Uint8Array>({ pull(c) { const p = iterator.next(); if (!p.done) c.enqueue(p.value); }, cancel: cancelLeft }, { highWaterMark: 0 });
      const sibling = new ReadableStream<Uint8Array>({ cancel: cancelRight });
      await expect(collectFramedOutput(source, sibling, Date.now() + 10000)).rejects.toThrow("OUTPUT_CHUNK_LIMIT");
      expect(cancelLeft).toHaveBeenCalledTimes(1); expect(cancelRight).toHaveBeenCalledTimes(1);
    }
  });
  it("shares the exact byte cap and rejects byte 67601 without text conversion", async () => {
    const result = await collectFramedOutput(stream([new Uint8Array(67599)]), stream([new Uint8Array([255])]), Date.now() + 1000);
    expect(result.bytes).toBe(67600); expect([...result.stderr]).toEqual([255]);
    for (const left of [true, false]) {
      const cancelLeft = vi.fn(), cancelRight = vi.fn(); let emitted = false;
      const excess = new ReadableStream<Uint8Array>({ pull(c) { if (!emitted) { emitted = true; c.enqueue(new Uint8Array(67601)); } }, cancel: cancelLeft });
      const stalled = new ReadableStream<Uint8Array>({ cancel: cancelRight });
      await expect(collectFramedOutput(left ? excess : stalled, left ? stalled : excess, Date.now() + 1000)).rejects.toThrow("OUTPUT_LIMIT");
      expect(cancelLeft).toHaveBeenCalledTimes(1); expect(cancelRight).toHaveBeenCalledTimes(1);
    }
  });
  it("copies each chunk before the producer reuses its buffer and owns the returned bytes", async () => {
    const shared = new Uint8Array(1); let value = 0;
    const reuse = new ReadableStream<Uint8Array>({ pull(c) {
      if (value === 2) { c.close(); return; }
      shared[0] = ++value; c.enqueue(shared);
    } }, { highWaterMark: 0 });
    const result = await collectFramedOutput(reuse, empty(), Date.now() + 1000);
    shared[0] = 99; expect([...result.stdout]).toEqual([1, 2]);
  });
  it("rejects text chunks in either stream and cancels its sibling", async () => {
    for (const left of [true, false]) {
      const cancelText = vi.fn(), cancelOther = vi.fn(); let emitted = false;
      const text = new ReadableStream({ pull(c) { if (!emitted) { emitted = true; c.enqueue("damaged text"); } }, cancel: cancelText });
      const invalid = text as unknown as ReadableStream<Uint8Array>;
      const other = new ReadableStream<Uint8Array>({ cancel: cancelOther });
      await expect(collectFramedOutput(left ? invalid : other, left ? other : invalid, Date.now() + 1000)).rejects.toThrow("NON_BINARY_OUTPUT");
      expect(cancelText).toHaveBeenCalledTimes(1); expect(cancelOther).toHaveBeenCalledTimes(1);
    }
  });
  it("enforces absolute deadlines even when reads resolve before the timer can run", async () => {
    const now = vi.spyOn(Date, "now"); let calls = 0; now.mockImplementation(() => 1000 + calls++);
    const cancel = vi.fn();
    try {
      const flood = new ReadableStream<Uint8Array>({ pull(c) { c.enqueue(new Uint8Array()); }, cancel });
      await expect(collectFramedOutput(flood, empty(), 1010)).rejects.toThrow("PROVIDER_DEADLINE");
      expect(calls).toBeLessThan(30); expect(cancel).toHaveBeenCalledTimes(1);
    } finally { now.mockRestore(); }
  });
  it("does not wait for nonsettling cancellation on deadline", async () => {
    const cancel = vi.fn(() => new Promise<void>(() => {}));
    await expect(collectFramedOutput(new ReadableStream<Uint8Array>({ cancel }),
      new ReadableStream<Uint8Array>({ cancel }), Date.now() + 25)).rejects.toThrow("PROVIDER_DEADLINE");
    expect(cancel).toHaveBeenCalledTimes(2);
  });
  it("handles either locked reader, both locked readers and stop rejections without leaks", async () => {
    const unhandled: unknown[] = [], onUnhandled = (error: unknown) => { unhandled.push(error); };
    process.on("unhandledRejection", onUnhandled);
    try {
      for (const left of [true, false]) {
        const locked = new ReadableStream<Uint8Array>(), reader = locked.getReader();
        const cancel = vi.fn(), other = new ReadableStream<Uint8Array>({ cancel });
        try {
          await expect(collectFramedOutput(left ? locked : other, left ? other : locked, Date.now() + 1000)).rejects.toBeInstanceOf(TypeError);
          expect(cancel).toHaveBeenCalledTimes(1);
        } finally { reader.releaseLock(); }
      }
      const left = new ReadableStream<Uint8Array>(), right = new ReadableStream<Uint8Array>();
      const lr = left.getReader(), rr = right.getReader();
      try { await expect(collectFramedOutput(left, right, Date.now() + 1000)).rejects.toBeInstanceOf(TypeError); }
      finally { lr.releaseLock(); rr.releaseLock(); }
      await new Promise<void>(resolve => setTimeout(resolve, 0)); expect(unhandled).toEqual([]);
    } finally { process.off("unhandledRejection", onUnhandled); }
  });
  it("propagates stream read failures and cancels the other direction", async () => {
    for (const left of [true, false]) {
      const failure = Error("OWNED_STREAM_FAILURE"), cancel = vi.fn(() => Promise.reject(Error("OWNED_CANCEL_FAILURE")));
      const failed = new ReadableStream<Uint8Array>({ pull(c) { c.error(failure); } });
      const other = new ReadableStream<Uint8Array>({ cancel });
      await expect(collectFramedOutput(left ? failed : other, left ? other : failed, Date.now() + 1000)).rejects.toBe(failure);
      expect(cancel).toHaveBeenCalledTimes(1);
    }
  });
  it("rejects invalid deadline policies before acquiring readers", async () => {
    const locked = new ReadableStream<Uint8Array>(), reader = locked.getReader();
    try {
      for (const deadline of [NaN, Infinity, 1.5, Date.now() - 1, Date.now() + 121000])
        await expect(collectFramedOutput(locked, empty(), deadline)).rejects.toThrow("INVALID_OUTPUT_POLICY");
    } finally { reader.releaseLock(); }
  });
});
