import { describe, expect, it } from "vitest";
import { decodeJsonRunnerFrame, JSON_RUNNER_FRAME_LIMITS } from "../../functions/src/execution/runner-protocol";

type FixtureRecord = Readonly<{ stdout: Uint8Array; exitCode?: number }>;
// Independent owned fixture encoder. This is not a production runner or authority source.
function frame(records: readonly FixtureRecord[], diagnostics: Uint8Array = new Uint8Array()) {
  const bytes = new Uint8Array(16 + records.length * 8 + records.reduce((n, r) => n + r.stdout.byteLength, 0) + diagnostics.byteLength);
  bytes.set([68, 83, 65, 74, 48, 48, 48, 49]);
  const view = new DataView(bytes.buffer); view.setUint16(8, records.length); view.setUint32(12, diagnostics.byteLength);
  let at = 16;
  records.forEach((record, ordinal) => {
    view.setUint16(at, ordinal); view.setUint16(at + 2, record.exitCode ?? 0); view.setUint32(at + 4, record.stdout.byteLength);
    bytes.set(record.stdout, at + 8); at += 8 + record.stdout.byteLength;
  });
  bytes.set(diagnostics, at); return bytes;
}
const emptyBytes = () => new Uint8Array();
const schedule = (count: number) => Array.from({ length: count }, (_, i) => `case-${String(i).padStart(4, "0")}`);
const one = () => frame([{ stdout: new Uint8Array([49]) }]);
const decodeOne = (bytes: Uint8Array, ids: unknown = ["case-0000"], stderr: Uint8Array = emptyBytes()) => decodeJsonRunnerFrame(bytes, ids, stderr);
function patch(bytes: Uint8Array, offset: number, value: number, width: 2 | 4) {
  const copy = Uint8Array.from(bytes), view = new DataView(copy.buffer);
  if (width === 2) view.setUint16(offset, value); else view.setUint32(offset, value);
  return copy;
}
describe("Untrusted JSON-case wire decoder; owned byte fixtures only", () => {
  it("assigns trusted schedule IDs, preserves exit codes and accepts structurally empty output", () => {
    const result = decodeJsonRunnerFrame(frame([{ stdout: emptyBytes(), exitCode: 255 }, { stdout: new Uint8Array([50]) }]),
      ["case-0400", "case-0007"], emptyBytes());
    expect(result.outputs.map(r => [r.caseId, r.exitCode, [...r.stdout]])).toEqual([["case-0400", 255, []], ["case-0007", 0, [50]]]);
    expect(result.payloadByteLength).toBe(1); expect(result.diagnostics.byteLength).toBe(0);
    expect(Object.isFrozen(result)).toBe(true); expect(Object.isFrozen(result.outputs)).toBe(true);
    expect(Object.isFrozen(result.outputs[0])).toBe(true);
  });
  it("accepts exactly 256 records and 65536 payload bytes in a 67600-byte envelope", () => {
    const json = new Uint8Array(256).fill(97); json[0] = 34; json[255] = 34;
    const bytes = frame(Array.from({ length: 256 }, () => ({ stdout: json })));
    expect(bytes.byteLength).toBe(67600);
    const result = decodeJsonRunnerFrame(bytes, schedule(256), emptyBytes());
    expect(result.outputs).toHaveLength(256); expect(result.payloadByteLength).toBe(65536);
    expect(result.outputs[255]?.stdout).toEqual(json);
    expect(JSON_RUNNER_FRAME_LIMITS).toEqual({ wireBytes: 67600, payloadBytes: 65536,
      diagnosticBytes: 4096, cases: 256, headerBytes: 16, recordBytes: 8 });
  });
  it("accepts the diagnostic maximum and counts diagnostics in the payload maximum", () => {
    const diagnostics = new Uint8Array(4096).fill(255), output = new Uint8Array(61440).fill(7);
    const result = decodeOne(frame([{ stdout: output }], diagnostics));
    expect(result.payloadByteLength).toBe(65536); expect(result.diagnostics).toEqual(diagnostics);
    expect(result.outputs[0]?.stdout).toEqual(output);
  });
  it("rejects payload 65537, per-record length 65537 and diagnostics 4097", () => {
    for (const bytes of [frame([{ stdout: new Uint8Array(65536) }], new Uint8Array(1)),
      frame([{ stdout: new Uint8Array(65537) }]), frame([{ stdout: emptyBytes() }], new Uint8Array(4097))])
      expect(() => decodeOne(bytes)).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects envelopes outside 16..67600 bytes and nonbinary transports", () => {
    for (const bytes of [new Uint8Array(), new Uint8Array(15), new Uint8Array(67601)])
      expect(() => decodeOne(bytes)).toThrow("INVALID_RUNNER_FRAME");
    expect(() => decodeOne("DSAJ0001" as unknown as Uint8Array)).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects every changed magic byte and any reserved field", () => {
    for (let i = 0; i < 8; i++) { const bytes = one(); bytes[i] = 0; expect(() => decodeOne(bytes)).toThrow("INVALID_RUNNER_FRAME"); }
    for (const reserved of [1, 256, 65535]) expect(() => decodeOne(patch(one(), 10, reserved, 2))).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects zero, oversized and schedule-mismatched case counts", () => {
    for (const count of [0, 2, 257, 65535]) expect(() => decodeOne(patch(one(), 8, count, 2))).toThrow("INVALID_RUNNER_FRAME");
    expect(() => decodeJsonRunnerFrame(frame([{ stdout: emptyBytes() }, { stdout: emptyBytes() }]),
      ["case-0000"], emptyBytes())).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects missing, duplicate, foreign and out-of-order ordinals", () => {
    const bytes = frame([{ stdout: emptyBytes() }, { stdout: emptyBytes() }]);
    for (const changed of [patch(bytes, 16, 1, 2), patch(bytes, 16, 65535, 2),
      patch(bytes, 24, 0, 2), patch(bytes, 24, 2, 2)])
      expect(() => decodeJsonRunnerFrame(changed, schedule(2), emptyBytes())).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects exit codes above 255", () => {
    for (const code of [256, 65535]) expect(() => decodeOne(patch(one(), 18, code, 2))).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects every truncated prefix of an otherwise valid record and diagnostics", () => {
    const bytes = frame([{ stdout: new Uint8Array([1, 2, 3]) }], new Uint8Array([4, 5]));
    for (let end = 0; end < bytes.length; end++) expect(() => decodeOne(bytes.subarray(0, end))).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects impossible lengths before allocating candidate-sized buffers", () => {
    for (const length of [2, 65537, 0xffffffff]) expect(() => decodeOne(patch(one(), 20, length, 4))).toThrow("INVALID_RUNNER_FRAME");
    for (const length of [1, 4097, 0xffffffff]) expect(() => decodeOne(patch(one(), 12, length, 4))).toThrow("INVALID_RUNNER_FRAME");
  });
  it("rejects trailing bytes and a declared diagnostic region that consumes missing records", () => {
    const bytes = one(), trailing = new Uint8Array(bytes.length + 1); trailing.set(bytes);
    expect(() => decodeOne(trailing)).toThrow("INVALID_RUNNER_FRAME");
    const two = frame([{ stdout: emptyBytes() }, { stdout: emptyBytes() }], new Uint8Array([1]));
    expect(() => decodeJsonRunnerFrame(two.subarray(0, 25), schedule(2), emptyBytes())).toThrow("INVALID_RUNNER_FRAME");
  });
  it("requires empty binary external supervisor stderr", () => {
    expect(() => decodeOne(one(), ["case-0000"], new Uint8Array([0]))).toThrow("INVALID_RUNNER_FRAME");
    expect(() => decodeOne(one(), ["case-0000"], "" as unknown as Uint8Array)).toThrow("INVALID_RUNNER_FRAME");
  });
  it("validates bounded unique case IDs rather than trusting a caller's type assertion", () => {
    for (const ids of [null, {}, [], schedule(257), ["case-0000", "case-0000"],
      ["case-0"], ["case-10000"], ["case-0000\n"], ["case-ABCD"], [1]])
      expect(() => decodeOne(one(), ids)).toThrow("INVALID_RUNNER_SCHEDULE");
  });
  it("rejects sparse, extra, symbolic and hidden schedule state without invoking accessors", () => {
    const sparse = new Array<string>(1);
    const alias = new Array<string>(2); alias[1] = "case-0001"; Object.defineProperty(alias, "extra", { value: "case-0000", enumerable: true });
    const extra = ["case-0000"]; Object.defineProperty(extra, "extra", { value: true, enumerable: true });
    const symbol = ["case-0000"]; Object.defineProperty(symbol, Symbol("extra"), { value: true });
    const hidden = ["case-0000"]; Object.defineProperty(hidden, "0", { value: "case-0000", enumerable: false });
    let getters = 0; const accessor = ["case-0000"];
    Object.defineProperty(accessor, "0", { get() { getters++; return "case-0000"; }, enumerable: true });
    for (const ids of [sparse, alias, extra, symbol, hidden, accessor]) expect(() => decodeOne(one(), ids)).toThrow("INVALID_RUNNER_SCHEDULE");
    expect(getters).toBe(0);
  });
  it("preserves non-JSON and invalid UTF-8 bytes without parsing, replacement or verdict inference", () => {
    const opaque = [new Uint8Array([34, 255, 34]), new Uint8Array([34, 195]),
      new TextEncoder().encode('{"x":1,"x":2}'), new TextEncoder().encode("1 trailing"),
      new TextEncoder().encode("9007199254740992")];
    const result = decodeJsonRunnerFrame(frame(opaque.map(stdout => ({ stdout }))), schedule(opaque.length), emptyBytes());
    expect(result.outputs.map(r => r.stdout)).toEqual(opaque);
    expect(Object.keys(result).sort()).toEqual(["diagnostics", "outputs", "payloadByteLength"]);
    expect(Object.keys(result.outputs[0]!).sort()).toEqual(["caseId", "exitCode", "stdout"]);
  });
  it("detaches source and schedule and gives each returned byte region separate ownership", () => {
    const source = frame([{ stdout: new Uint8Array([1, 2]) }, { stdout: new Uint8Array([3]) }], new Uint8Array([4]));
    const ids = ["case-0000", "case-0001"], result = decodeJsonRunnerFrame(source, ids, emptyBytes());
    source.fill(99); ids[0] = "case-0999";
    expect(result.outputs.map(r => [r.caseId, [...r.stdout]])).toEqual([["case-0000", [1, 2]], ["case-0001", [3]]]);
    expect([...result.diagnostics]).toEqual([4]);
    result.outputs[0]!.stdout[0] = 88; result.diagnostics[0] = 77;
    expect([...result.outputs[1]!.stdout]).toEqual([3]); expect([...result.outputs[0]!.stdout]).toEqual([88, 2]);
    expect(source[24]).toBe(99);
  });
  it("rejects a Proxy hiding an index when its own length descriptor still declares two", () => {
    let lengthReads = 0, keyReads = 0;
    const inconsistent = new Proxy(["case-0000", "case-0001"], {
      get(target, key, receiver) { if (key === "length") { lengthReads++; return 1; } return Reflect.get(target, key, receiver); },
      ownKeys() { keyReads++; return ["0", "length"]; },
    });
    expect(() => decodeOne(one(), inconsistent)).toThrow("INVALID_RUNNER_SCHEDULE");
    expect(lengthReads).toBe(0); expect(keyReads).toBe(1);
  });
  it("never lets changing get(length) normalize a schedule to zero cases", () => {
    let lengthReads = 0, keyReads = 0;
    const changing = new Proxy(["case-0000"], {
      get(target, key, receiver) { if (key === "length") return ++lengthReads <= 4 ? 1 : 0; return Reflect.get(target, key, receiver); },
      ownKeys(target) { keyReads++; return Reflect.ownKeys(target); },
    });
    expect(() => decodeOne(frame([]), changing)).toThrow("INVALID_RUNNER_FRAME");
    expect(decodeOne(one(), changing).outputs.map(r => r.caseId)).toEqual(["case-0000"]);
    expect(lengthReads).toBe(0); expect(keyReads).toBe(2);
  });
});
