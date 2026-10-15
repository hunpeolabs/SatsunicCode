import { createHash } from "node:crypto";
/** JSON-case framing only. Parsed bytes are untrusted data, never an authenticated outcome. */
export const ASCII_RUNNER_ENVELOPE_BYTES = 90276;
export const JSON_RUNNER_FRAME_LIMITS = Object.freeze({ wireBytes: 67600, payloadBytes: 65536,
  diagnosticBytes: 4096, cases: 256, headerBytes: 16, recordBytes: 8 });
const MAGIC = [68, 83, 65, 74, 48, 48, 48, 49] as const; // DSAJ0001, no text decoding.
export type UntrustedRunnerCase = Readonly<{ caseId: string; exitCode: number; stdout: Uint8Array }>;
export type UntrustedJsonRunnerBundle = Readonly<{ outputs: readonly UntrustedRunnerCase[];
  diagnostics: Uint8Array; payloadByteLength: number }>;
export type UntrustedNativeRunnerBundle = Readonly<{ observations: readonly UntrustedRunnerCase[];
  diagnostics: Uint8Array; payloadByteLength: number }>;
const NATIVE_MAGIC=[68,83,65,78,48,48,48,49] as const; // DSAN0001, separate native trace protocol.
function invalid(): never { throw Error("INVALID_RUNNER_FRAME"); }

/** Hashes bind exact bytes; they do not establish supervisor or provider authority. */
export function decodeAsciiRunnerEnvelope(raw: string, expectedInputDigest: string,
  schedule: unknown, externalStderr: Uint8Array): UntrustedJsonRunnerBundle {
  return decodeJsonRunnerFrame(decodeEnvelopeBytes(raw,expectedInputDigest),schedule,externalStderr);
}
export function decodeAsciiNativeRunnerEnvelope(raw:string,expectedInputDigest:string,schedule:unknown,externalStderr:Uint8Array):UntrustedNativeRunnerBundle {
  return decodeNativeRunnerFrame(decodeEnvelopeBytes(raw,expectedInputDigest),schedule,externalStderr);
}
function decodeEnvelopeBytes(raw:string,expectedInputDigest:string):Uint8Array {
  if (typeof raw !== "string" || raw.length > ASCII_RUNNER_ENVELOPE_BYTES ||
      !/^[0-9a-f]{64}$/.test(expectedInputDigest)) invalid();
  const match = /^DSAB0001:([0-9a-f]{64}):([0-9a-f]{64}):([A-Za-z0-9+/]+={0,2})\n$/.exec(raw);
  if (!match || match[0].length !== raw.length || match[1] !== expectedInputDigest) invalid();
  const encoded = match[3]!;
  if (encoded.length > 90136 || encoded.length % 4 !== 0) invalid();
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.byteLength > JSON_RUNNER_FRAME_LIMITS.wireBytes || bytes.toString("base64") !== encoded ||
      createHash("sha256").update(bytes).digest("hex") !== match[2]) invalid();
  return bytes;
}

function scheduleSnapshot(raw: unknown): readonly string[] {
  if (!Array.isArray(raw))
    throw Error("INVALID_RUNNER_SCHEDULE");
  // One coherent own-descriptor snapshot; never consult a potentially inconsistent get(length).
  const descriptors = Object.getOwnPropertyDescriptors<object>(raw);
  const lengthDescriptor = descriptors["length"];
  if (!lengthDescriptor || !Object.hasOwn(lengthDescriptor, "value") ||
      lengthDescriptor.enumerable !== false || lengthDescriptor.configurable !== false)
    throw Error("INVALID_RUNNER_SCHEDULE");
  const length: unknown = lengthDescriptor.value;
  if (typeof length !== "number" || !Number.isSafeInteger(length) ||
      length < 1 || length > JSON_RUNNER_FRAME_LIMITS.cases) throw Error("INVALID_RUNNER_SCHEDULE");
  const keys = Reflect.ownKeys(descriptors);
  if (keys.length !== length + 1 || keys.some(key => typeof key !== "string" ||
      key !== "length" && (!/^(0|[1-9][0-9]*)$/.test(key) || Number(key) >= length)))
    throw Error("INVALID_RUNNER_SCHEDULE");
  const result: string[] = [], seen = new Set<string>();
  for (let i = 0; i < length; i++) {
    const d = descriptors[String(i)];
    if (!d || !d.enumerable || !Object.hasOwn(d, "value") || typeof d.value !== "string" ||
        d.value.length !== 9 || !/^case-[0-9]{4}$/.test(d.value) || seen.has(d.value)) throw Error("INVALID_RUNNER_SCHEDULE");
    seen.add(d.value); result.push(d.value);
  }
  return Object.freeze(result);
}

/** Caller supplies the trusted server schedule; this function validates shape, not authority.
 * Returned byte arrays are detached copies, mutable only by their recipient. No JSON interpretation occurs. */
export function decodeJsonRunnerFrame(raw: Uint8Array, rawSchedule: unknown,
  externalStderr: Uint8Array): UntrustedJsonRunnerBundle {
  return decodeFrame(raw,rawSchedule,externalStderr,MAGIC);
}
export function decodeNativeRunnerFrame(raw:Uint8Array,rawSchedule:unknown,externalStderr:Uint8Array):UntrustedNativeRunnerBundle {
  const bundle=decodeFrame(raw,rawSchedule,externalStderr,NATIVE_MAGIC);
  return Object.freeze({observations:bundle.outputs,diagnostics:bundle.diagnostics,payloadByteLength:bundle.payloadByteLength});
}
function decodeFrame(raw:Uint8Array,rawSchedule:unknown,externalStderr:Uint8Array,magic:readonly number[]):UntrustedJsonRunnerBundle {
  const schedule = scheduleSnapshot(rawSchedule), limits = JSON_RUNNER_FRAME_LIMITS;
  if (!(raw instanceof Uint8Array) || raw.byteLength < limits.headerBytes || raw.byteLength > limits.wireBytes ||
      !(externalStderr instanceof Uint8Array) || externalStderr.byteLength !== 0) invalid();
  const bytes = Uint8Array.from(raw), view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (magic.some((value, i) => bytes[i] !== value)) invalid();
  const count = view.getUint16(8, false), reserved = view.getUint16(10, false), diagnosticLength = view.getUint32(12, false);
  if (count < 1 || count > limits.cases || count !== schedule.length || reserved !== 0 ||
      diagnosticLength > limits.diagnosticBytes) invalid();
  const records: { offset: number; length: number; exitCode: number }[] = [];
  let at = limits.headerBytes, payload = diagnosticLength;
  for (let i = 0; i < count; i++) {
    if (bytes.byteLength - at < limits.recordBytes) invalid();
    const ordinal = view.getUint16(at, false), exitCode = view.getUint16(at + 2, false), length = view.getUint32(at + 4, false);
    at += limits.recordBytes;
    if (ordinal !== i || exitCode > 255 || length > limits.payloadBytes || length > bytes.byteLength - at ||
        payload + length > limits.payloadBytes) invalid();
    payload += length;
    records.push({ offset: at, length, exitCode });
    at += length;
  }
  if (bytes.byteLength - at !== diagnosticLength) invalid();
  // Validate the entire detached envelope before allocating any returned output region.
  const outputs: UntrustedRunnerCase[] = records.map((record, i) => Object.freeze({
    caseId: schedule[i]!, exitCode: record.exitCode,
    stdout: Uint8Array.from(bytes.subarray(record.offset, record.offset + record.length)),
  }));
  return Object.freeze({ outputs: Object.freeze(outputs), diagnostics: Uint8Array.from(bytes.subarray(at)), payloadByteLength: payload });
}
